const { fail } = require("../../middleware/error.middleware");

async function transaction(db, work) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const result = await work(conn);
        await conn.commit();
        return result;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

async function one(db, sql, params) {
    const [rows] = await db.execute(sql, params);
    if (!rows.length) fail(404, "Resource unavailable");
    return rows[0];
}

const branch = (db, user, id) => one(db,
    "SELECT branch_id FROM branches WHERE tenant_id=? AND branch_id=? AND status='active' FOR UPDATE",
    [user.tenant, id]);

async function list(db, user, filters) {
    let sql = `SELECT t.* FROM restaurant_tables t JOIN branches b
        ON b.tenant_id=t.tenant_id AND b.branch_id=t.branch_id
        WHERE t.tenant_id=? AND b.status='active'`;
    const params = [user.tenant];
    if (filters.branch_id || user.branch) {
        sql += " AND t.branch_id=?";
        params.push(user.branch || filters.branch_id);
    }
    if (filters.status) {
        sql += " AND t.status=?";
        params.push(filters.status);
    }
    if (filters.search) {
        sql += " AND INSTR(t.table_number,?)>0";
        params.push(filters.search);
    }
    const [rows] = await db.execute(sql + " ORDER BY t.table_id", params);
    return rows;
}

function table(db, user, id, lock = false) {
    return one(db, `SELECT t.* FROM restaurant_tables t JOIN branches b
        ON b.tenant_id=t.tenant_id AND b.branch_id=t.branch_id
        WHERE t.tenant_id=? AND t.table_id=? AND b.status='active'` +
        (user.branch ? " AND t.branch_id=?" : "") + (lock ? " FOR UPDATE" : ""),
        user.branch ? [user.tenant, id, user.branch] : [user.tenant, id]);
}

const key = t => [t.tenant_id, t.branch_id, t.table_id];
const scope = " WHERE tenant_id=? AND branch_id=? AND table_id=?";

async function insert(db, user, data) {
    const [result] = await db.execute(
        `INSERT INTO restaurant_tables
         (tenant_id,branch_id,table_number,capacity,location_description,status) VALUES (?,?,?,?,?,?)`,
        [user.tenant, data.branch_id, data.table_number, data.capacity ?? 2,
            data.location_description ?? null, data.status ?? "available"]);
    return table(db, user, result.insertId);
}

function update(db, t, data) {
    const row = { ...t, ...data };
    return db.execute(`UPDATE restaurant_tables SET table_number=?,capacity=?,location_description=?,status=?` + scope,
        [row.table_number, row.capacity, row.location_description, row.status, ...key(t)]);
}

function qr(db, t, lock = false) {
    return one(db, `SELECT *, (expires_at IS NOT NULL AND expires_at<=CURRENT_TIMESTAMP) AS past_due
        FROM qr_codes` + scope + (lock ? " FOR UPDATE" : ""), key(t));
}

function saveQR(db, t, code, create) {
    if (create) return db.execute(
        `INSERT INTO qr_codes (tenant_id,branch_id,table_id,token,destination_url,status,expires_at)
         VALUES (?,?,?,?,?,?,NULL)`,
        [...key(t), code.token, code.destination_url, t.status === "inactive" ? "revoked" : "active"]);
    return db.execute(`UPDATE qr_codes SET token=?,destination_url=?,status='active',expires_at=NULL` + scope,
        [code.token, code.destination_url, ...key(t)]);
}

function setStatus(db, t, status) {
    // Preserve explicit expiry even when the table is subsequently deactivated.
    return db.execute("UPDATE qr_codes SET status=?" + scope + " AND status<>'expired'",
        [status, ...key(t)]);
}

function scan(db, token) {
    return one(db, `SELECT n.tenant_id,COALESCE(p.display_name,n.tenant_name) AS restaurant_name,
        b.branch_id,b.branch_name,t.table_id,t.table_number
        FROM qr_codes q JOIN restaurant_tables t ON t.tenant_id=q.tenant_id
          AND t.branch_id=q.branch_id AND t.table_id=q.table_id
        JOIN branches b ON b.tenant_id=t.tenant_id AND b.branch_id=t.branch_id
        JOIN tenants n ON n.tenant_id=b.tenant_id
        LEFT JOIN restaurant_profiles p ON p.tenant_id=n.tenant_id
        WHERE q.token=? AND q.status='active' AND (q.expires_at IS NULL OR q.expires_at>CURRENT_TIMESTAMP)
          AND t.status<>'inactive' AND b.status='active' AND n.status IN ('trial','active')`, [token]);
}

module.exports = { transaction, branch, list, table, insert, update, qr, saveQR, setStatus, scan };
