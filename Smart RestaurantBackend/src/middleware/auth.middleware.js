const jwt = require("jsonwebtoken");
const { id } = require("../modules/table/table.validation");
const { fail } = require("./error.middleware");

module.exports = (db, secret) => async (req, res, next) => {
    if (!secret || Buffer.byteLength(secret) < 32) fail(503, "JWT verification unavailable");
    try {
        const token = /^Bearer (\S+)$/i.exec(req.get("authorization"))?.[1];
        const claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
        if (!claims.exp) fail(401);
        req.user = {
            tenant: id(claims.tenant_id),
            user: id(claims.sub ?? claims.user_id),
            branch: claims.branch_id === undefined ? null : id(claims.branch_id)
        };
    } catch {
        fail(401, "Invalid or missing bearer token");
    }
    const [owners] = await db.execute(
        `SELECT 1 FROM tenant_memberships m
         JOIN users u ON u.user_id=m.user_id
         JOIN tenants t ON t.tenant_id=m.tenant_id
         JOIN tenant_membership_roles r ON r.tenant_id=m.tenant_id AND r.membership_id=m.membership_id
         WHERE m.tenant_id=? AND m.user_id=? AND m.status='active' AND u.status='active'
           AND t.status IN ('active','trial') AND r.role_code='owner'`,
        [req.user.tenant, req.user.user]);
    if (!owners.length) fail(403, "Active owner membership required");
    next();
};
