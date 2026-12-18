const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

// Run the repository SQL against a disposable database. SQLite has no FOR UPDATE.
function fixture() {
    const sql = new DatabaseSync(":memory:");
    sql.exec(`
        CREATE TABLE tenants(tenant_id,tenant_name,status);
        CREATE TABLE restaurant_profiles(tenant_id,display_name);
        CREATE TABLE users(user_id INTEGER,status);
        CREATE TABLE tenant_memberships(tenant_id INTEGER,user_id INTEGER,membership_id,status);
        CREATE TABLE tenant_membership_roles(tenant_id INTEGER,membership_id,role_code);
        CREATE TABLE branches(tenant_id INTEGER,branch_id INTEGER,branch_name,status);
        CREATE TABLE restaurant_tables(table_id INTEGER PRIMARY KEY,tenant_id INTEGER,branch_id INTEGER,
            table_number TEXT,capacity,location_description,status,UNIQUE(tenant_id,branch_id,table_number));
        CREATE TABLE qr_codes(qr_code_id INTEGER PRIMARY KEY,tenant_id INTEGER,branch_id INTEGER,
            table_id INTEGER UNIQUE,token TEXT UNIQUE,destination_url,status,expires_at);
        INSERT INTO tenants VALUES (1,'Cafe','active'),(2,'Other','active');
        INSERT INTO users VALUES (1,'active'),(2,'active');
        INSERT INTO tenant_memberships VALUES (1,1,1,'active'),(1,2,2,'active'),(2,1,3,'active');
        INSERT INTO tenant_membership_roles VALUES (1,1,'owner'),(1,2,'cashier'),(2,3,'owner');
        INSERT INTO branches VALUES (1,1,'Main','active'),(1,2,'West','active'),(2,3,'Other','active');
    `);
    return {
        sql, getConnection() { return this; },
        beginTransaction: () => sql.exec("BEGIN"), commit: () => sql.exec("COMMIT"),
        rollback: () => sql.exec("ROLLBACK"), release() {},
        execute(query, args) {
            const stmt = sql.prepare(query.replace(/ FOR UPDATE$/, ""));
            if (query.startsWith("SELECT")) return [stmt.all(...args)];
            try {
                return [{ insertId: stmt.run(...args).lastInsertRowid }];
            } catch (err) {
                if (err.errcode === 2067) {
                    err.code = "ER_DUP_ENTRY";
                    if (err.message.includes("table_number")) err.message += " uq_table_number";
                }
                throw err;
            }
        }
    };
}

async function setup(t) {
    const db = fixture();
    const config = { JWT_SECRET: "x".repeat(32), QR_MENU_URL: "https://example.org/menu" };
    const server = app(db, config).listen(0, "127.0.0.1");
    await require("node:events").once(server, "listening");
    t.after(() => { server.close(); db.sql.close(); });
    async function request(method, path, status, body, claims = {}) {
        const headers = { "Content-Type": "application/json" };
        if (claims) headers.Authorization = "Bearer " + jwt.sign(
            { sub: "1", tenant_id: 1, ...claims }, config.JWT_SECRET, { expiresIn: "5m" });
        const url = "http://127.0.0.1:" + server.address().port + "/api" +
            (path.startsWith("/public") ? "" : "/restaurant-tables") + path;
        const res = await fetch(url, { method, headers, body: JSON.stringify(body) });
        assert.equal(res.status, status, method + " " + path);
        return res.headers.get("content-type").includes("image/png") ? res : res.json();
    }
    return { request, sql: db.sql, scan: (token, status) =>
        request("GET", "/public/qr/" + token, status, undefined, null) };
}

const input = { branch_id: 1, table_number: "A1" };
const qr = "/1/qr-code";

test("creation, filters, updates, dynamic PNG and download", async t => {
    const { request, scan } = await setup(t);
    const { table, qr_code, image_base64 } = await request("POST", "", 201, input);
    assert.equal(table.capacity, 2);
    assert.match(qr_code.token, /^[0-9a-f]{64}$/);
    assert.equal(qr_code.destination_url, "https://example.org/menu?token=" + qr_code.token);
    assert.equal((await scan(qr_code.token, 200)).restaurant_name, "Cafe");
    await request("POST", "", 409, input);
    await request("POST", "", 201, { ...input, branch_id: 2 });
    await request("PUT", "/1", 200, { capacity: 6 });
    await request("PATCH", "/1/status", 200, { status: "reserved" });
    assert.equal((await request("GET", "/1", 200)).capacity, 6);
    assert.equal((await request("GET", "?branch_id=1&search=A&status=reserved", 200)).length, 1);
    assert.equal((await request("GET", qr, 200)).token, qr_code.token);
    for (const action of ["image", "download"]) {
        const res = await request("GET", qr + "/" + action, 200);
        if (action === "download") assert.match(res.headers.get("content-disposition"), /attachment/);
        const bytes = Buffer.from(await res.arrayBuffer());
        assert.equal(bytes.subarray(1, 4).toString(), "PNG");
        assert.equal(bytes.toString("base64"), image_base64);
    }
});

test("revocation, expiration, rotation and deactivation", async t => {
    const { request, scan, sql } = await setup(t);
    const { qr_code } = await request("POST", "", 201, input);
    await request("PATCH", qr + "/revoke", 200);
    await scan(qr_code.token, 404);
    await request("PATCH", qr + "/reactivate", 200);
    await scan(qr_code.token, 200);
    const next = await request("POST", qr + "/regenerate", 200);
    assert.equal(next.qr_code_id, qr_code.qr_code_id);
    await scan(qr_code.token, 404);
    await scan(next.token, 200);
    sql.exec("UPDATE qr_codes SET expires_at='2000-01-01'");
    await scan(next.token, 404);
    await request("PATCH", qr + "/reactivate", 409);
    const fresh = await request("POST", qr + "/regenerate", 200);
    await request("DELETE", "/1", 200);
    assert.equal((await request("GET", qr, 200)).status, "revoked");
    await request("PATCH", qr + "/reactivate", 409);
    await scan(fresh.token, 404);
});

test("owner, branch, tenant and input boundaries", async t => {
    const { request } = await setup(t);
    await request("GET", "", 401, undefined, null);
    await request("GET", "", 403, undefined, { sub: "2", role: "owner" });
    await request("POST", "", 400, { ...input, tenant_id: 2 });
    await request("POST", "", 400, { ...input, capacity: 0 });
    await request("POST", "", 404, { ...input, branch_id: 3 });
    await request("POST", "", 403, input, { branch_id: 2 });
    await request("POST", "", 201, input);
    await request("GET", qr, 404, undefined, { tenant_id: 2 });
    await request("DELETE", "/1", 404, undefined, { branch_id: 2 });
    assert.deepEqual(await request("GET", "", 200, undefined, { branch_id: 2 }), []);
});

test("QR insert failure rolls back table", async t => {
    const { request, sql } = await setup(t);
    sql.exec("CREATE TRIGGER reject_qr BEFORE INSERT ON qr_codes BEGIN SELECT RAISE(ABORT,'failure'); END");
    await request("POST", "", 500, input);
    assert.deepEqual(await request("GET", "", 200), []);
});

test("explicit expiry survives deactivation and reopening", async t => {
    const { request, sql } = await setup(t);
    await request("POST", "", 201, input);
    sql.exec("UPDATE qr_codes SET status='expired'");
    await request("DELETE", "/1", 200);
    await request("PATCH", "/1/status", 200, { status: "available" });
    await request("PATCH", qr + "/reactivate", 409);
});
