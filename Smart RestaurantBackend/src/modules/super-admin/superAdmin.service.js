const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { randomUUID, createHash } = require("node:crypto");
const { fail } = require("../../middleware/error.middleware");

const digest = value => createHash("sha256").update(value).digest("hex");
const audience = "superadmin";

async function account(db, email) {
    const [rows] = await db.execute(
        `SELECT u.user_id,u.email,u.password_hash,u.status,a.session_hash,
                EXISTS (SELECT 1 FROM tenant_memberships m
                    JOIN tenant_membership_roles r ON r.tenant_id=m.tenant_id AND r.membership_id=m.membership_id
                    WHERE m.user_id=u.user_id AND m.status='active' AND r.role_code='superadmin' AND r.superadmin_key=1) AS has_role,
                a.user_id AS admin_id
         FROM users u LEFT JOIN super_admin_accounts a ON a.user_id=u.user_id AND a.singleton_key=1 WHERE u.email=?`, [email]);
    return rows[0];
}

function authorized(row, email) {
    return row && row.email === email && row.status === "active" && row.admin_id && row.has_role;
}

function service(db, config) {
    const email = config.SUPERADMIN_EMAIL;
    const secret = config.JWT_SECRET;
    const profile = { email, role: audience };

    async function login(credentials) {
        // Always perform the same lookup and bcrypt work for other email addresses.
        const row = await account(db, email);
        const valid = row && await bcrypt.compare(credentials.password, row.password_hash);
        if (!valid || credentials.email !== email || row.email !== email)
            fail(401, "Invalid email or password");
        if (!authorized(row, email)) fail(403, "Access denied");

        const jti = randomUUID();
        const token = jwt.sign({ ...profile, user_id: row.user_id }, secret, {
            subject: String(row.user_id), audience, algorithm: "HS256", jwtid: jti,
            expiresIn: config.JWT_EXPIRES_IN
        });
        const [result] = await db.execute(
            "UPDATE super_admin_accounts SET session_hash=? WHERE user_id=?", [digest(jti), row.user_id]);
        if (!result.affectedRows) fail(403, "Access denied");
        return { ...profile, token };
    }

    function authenticateToken(req, res, next) {
        try {
            const token = /^Bearer (\S+)$/i.exec(req.get("authorization"))?.[1];
            req.claims = jwt.verify(token, secret, { algorithms: ["HS256"], audience });
            if (!req.claims.exp || typeof req.claims.jti !== "string") fail(401);
        } catch {
            fail(401, "Invalid or expired session");
        }
        next();
    }

    async function authorizeSuperAdmin(req, res, next) {
        const claims = req.claims;
        if (claims.email !== email || claims.role !== audience) fail(403, "Access denied");
        const row = await account(db, email);
        if (!authorized(row, email) || claims.sub !== String(row.user_id) || claims.user_id !== row.user_id)
            fail(403, "Access denied");
        if (row.session_hash !== digest(claims.jti)) fail(401, "Invalid or expired session");
        next();
    }

    async function logout(claims) {
        await db.execute("UPDATE super_admin_accounts SET session_hash=NULL WHERE user_id=? AND session_hash=?",
            [claims.user_id, digest(claims.jti)]);
    }
    return { login, authenticateToken, authorizeSuperAdmin, profile, logout };
}

module.exports = { service, account, authorized };
