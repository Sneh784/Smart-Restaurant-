const bcrypt = require("bcrypt");
const { account, authorized } = require("./superAdmin.service");

async function seed(db, config) {
    const email = config.SUPERADMIN_EMAIL;
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const existing = await account(conn, email);
        if (existing) {
            if (!authorized(existing, email)) throw new Error("Account conflict");
            await conn.commit();
            return false;
        }
        const tenant = config.SUPERADMIN_TENANT_ID;
        const [rows] = await conn.execute(
            "SELECT tenant_id FROM tenants WHERE status IN ('trial','active')" +
            (tenant ? " AND tenant_id=?" : "") + " LIMIT 2 FOR UPDATE", tenant ? [tenant] : []);
        if (rows.length !== 1) throw new Error("Select one active SUPERADMIN_TENANT_ID");
        const tenantId = rows[0].tenant_id;
        const hash = await bcrypt.hash(config.SUPERADMIN_PASSWORD, Number(config.BCRYPT_SALT_ROUNDS));
        const [user] = await conn.execute(
            "INSERT INTO users (email,password_hash,full_name) VALUES (?,?,'Super Admin')", [email, hash]);
        await conn.execute("INSERT INTO super_admin_accounts (user_id) VALUES (?)", [user.insertId]);
        const [membership] = await conn.execute(
            `INSERT INTO tenant_memberships (tenant_id,user_id,status,joined_at)
             VALUES (?,?,'active',CURRENT_TIMESTAMP)`, [tenantId, user.insertId]);
        await conn.execute(
            "INSERT INTO tenant_membership_roles (tenant_id,membership_id,role_code) VALUES (?,?,'superadmin')",
            [tenantId, membership.insertId]);
        await conn.commit();
        return true;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

if (require.main === module) {
    require("dotenv").config();
    const config = require("../../config/env").validate(process.env);
    const db = require("../../config/database");
    seed(db, config).then(created => console.log(created ? "Super Admin created" : "Already seeded"))
        .catch(error => {
            console.error("Seed failed", error.code || "Check tenant selection and existing account conflicts");
            process.exitCode = 1;
        }).finally(() => db.end());
}
module.exports = seed;
