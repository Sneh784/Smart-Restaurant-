const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { randomBytes } = require("node:crypto");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const seed = require("../src/modules/super-admin/seed");
const { validate } = require("../src/config/env");

const config = validate({
    SUPERADMIN_EMAIL: "root@example.test",
    SUPERADMIN_PASSWORD: randomBytes(20).toString("hex"),
    JWT_SECRET: randomBytes(32).toString("hex"),
    BCRYPT_SALT_ROUNDS: "10", JWT_EXPIRES_IN: "1d"
});
const credentials = { email: config.SUPERADMIN_EMAIL, password: config.SUPERADMIN_PASSWORD };

function fixture(t) {
    const sql = new DatabaseSync(":memory:");
    t.after(() => sql.close());
    sql.exec(`
        CREATE TABLE users(user_id INTEGER PRIMARY KEY,email TEXT UNIQUE,password_hash,full_name,status DEFAULT 'active');
        CREATE TABLE tenants(tenant_id INTEGER,status);
        INSERT INTO tenants VALUES (1,'active');
        CREATE TABLE super_admin_accounts(user_id INTEGER PRIMARY KEY,session_hash,
            singleton_key INTEGER GENERATED ALWAYS AS (1) STORED UNIQUE);
        CREATE TABLE tenant_memberships(membership_id INTEGER PRIMARY KEY,tenant_id INTEGER,user_id INTEGER,status,joined_at);
        CREATE TABLE tenant_membership_roles(tenant_id INTEGER,membership_id INTEGER,role_code,
            superadmin_key INTEGER GENERATED ALWAYS AS (CASE WHEN role_code='superadmin' THEN 1 END) STORED UNIQUE);
    `);
    return {
        sql, getConnection() { return this; }, release() {},
        beginTransaction: () => sql.exec("BEGIN"), commit: () => sql.exec("COMMIT"),
        rollback: () => sql.exec("ROLLBACK"),
        execute(query, args) {
            const stmt = sql.prepare(query.replace(" FOR UPDATE", ""));
            if (query.startsWith("SELECT")) return [stmt.all(...args)];
            const result = stmt.run(...args);
            return [{ insertId: result.lastInsertRowid, affectedRows: result.changes }];
        }
    };
}

async function setup(t, overrides = {}) {
    const db = fixture(t);
    await seed(db, config);
    const server = app(db, { ...config, ...overrides }).listen(0, "127.0.0.1");
    await require("node:events").once(server, "listening");
    t.after(() => server.close());
    async function request(path, status, body, token) {
        const headers = { "Content-Type": "application/json" };
        if (token) headers.Authorization = "Bearer " + token;
        const res = await fetch("http://127.0.0.1:" + server.address().port + "/api/superadmin/" + path, {
            method: path === "profile" ? "GET" : "POST", headers, body: JSON.stringify(body)
        });
        assert.equal(res.status, status);
        return res.json();
    }
    return { db, sql: db.sql, request, profile: (token, status) => request("profile", status, undefined, token) };
}

test("seed rejects missing singleton migration before creating users", async t => {
    const db = fixture(t);
    db.sql.exec("ALTER TABLE tenant_membership_roles RENAME COLUMN superadmin_key TO missing_key");
    await assert.rejects(seed(db, config), /superadmin_key/);
    assert.equal(db.sql.prepare("SELECT COUNT(*) n FROM users").get().n, 0);
});

test("seed is idempotent, preserves hash and enforces global uniqueness", async t => {
    const db = fixture(t);
    assert.equal(await seed(db, config), true);
    const hash = () => db.sql.prepare("SELECT password_hash FROM users").get().password_hash;
    const before = hash();
    assert.match(before, /^\$2[ab]\$10\$/);
    assert.equal(await seed(db, { ...config, SUPERADMIN_PASSWORD: randomBytes(20).toString("hex") }), false);
    assert.equal(hash(), before);
    assert.throws(() => db.sql.exec("INSERT INTO super_admin_accounts(user_id) VALUES(2)"), /UNIQUE/);
    assert.throws(() => db.sql.exec("INSERT INTO tenant_membership_roles VALUES(2,2,'superadmin')"), /UNIQUE/);
    await assert.rejects(seed(db, { ...config, SUPERADMIN_EMAIL: "other@example.test" }), /UNIQUE/);
    assert.equal(db.sql.prepare("SELECT count(*) n FROM users").get().n, 1);
});

test("seed refuses to promote an existing user and rolls back role conflicts", async t => {
    const db = fixture(t);
    db.sql.exec("INSERT INTO tenant_membership_roles VALUES(2,2,'superadmin')");
    await assert.rejects(seed(db, config), /UNIQUE/);
    assert.equal(db.sql.prepare("SELECT count(*) n FROM super_admin_accounts").get().n, 0);
    db.sql.prepare("INSERT INTO users(email) VALUES (?)").run(credentials.email);
    await assert.rejects(seed(db, config), /conflict/);
});

test("login, session replacement, profile and persistent logout", async t => {
    const { request, profile } = await setup(t);
    const result = await request("login", 200, credentials);
    assert.deepEqual(Object.keys(result.data).sort(), ["email", "role", "token"]);
    const { token } = result.data;
    assert.equal(jwt.verify(token, config.JWT_SECRET).user_id, 1);
    assert.deepEqual((await profile(token, 200)).data, { email: credentials.email, role: "superadmin" });
    const next = (await request("login", 200, credentials)).data.token;
    await profile(token, 401);
    await request("logout", 200, undefined, next);
    await profile(next, 401);
});

test("generic rejection, malformed data, body role injection and rate limiting", async t => {
    const { request } = await setup(t);
    const wrong = await request("login", 401, { ...credentials, email: "other@example.test" });
    assert.deepEqual(await request("login", 401, { ...credentials, password: "wrong" }), wrong);
    await request("login", 400, { ...credentials, email: "" });
    await request("login", 400, { ...credentials, password: "" });
    await request("login", 400, { ...credentials, role: "superadmin" });
    await request("login", 429, credentials);
});

test("invalid, expired and non-admin tokens and live role checks", async t => {
    const { sql, request, profile } = await setup(t);
    await profile("invalid", 401);
    await profile(undefined, 401);
    const token = (await request("login", 200, credentials)).data.token;
    const claims = jwt.decode(token);
    await profile(jwt.sign({ ...claims, exp: 1 }, config.JWT_SECRET), 401);
    for (const role of ["manager", "cashier", "kitchen_staff", "admin"]) {
        await profile(jwt.sign({ ...claims, role }, config.JWT_SECRET), 403);
    }
    sql.exec("UPDATE tenant_membership_roles SET role_code='manager'");
    await profile(token, 403);
    await request("login", 403, credentials);
});

test("startup checks and production HTTPS enforcement", async t => {
    for (const key of Object.keys(config)) assert.throws(() => validate({ ...config, [key]: "" }));
    const { request } = await setup(t, { NODE_ENV: "production" });
    await request("login", 403, credentials);
});

test("database rejection returns 503 without leaking credentials or blocking recovery", async t => {
    const { db, request } = await setup(t);
    const execute = db.execute;
    db.execute = () => {
        throw Object.assign(new Error("private database details"), { code: "ER_ACCESS_DENIED_ERROR" });
    };
    for (let i = 0; i < 6; i++) {
        assert.deepEqual(await request("login", 503, credentials), { error: "Database service unavailable" });
    }
    db.execute = execute;
    await request("login", 200, credentials);
});
