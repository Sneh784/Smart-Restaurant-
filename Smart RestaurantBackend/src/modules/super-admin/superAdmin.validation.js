const { emailPattern } = require("../../config/env");
const { fail } = require("../../middleware/error.middleware");

module.exports = function validateSuperAdminLogin(req, res, next) {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || email.length > 254 || !emailPattern.test(email.trim()) ||
        typeof password !== "string" || !password.trim() || Buffer.byteLength(password) > 72 ||
        Object.keys(req.body).some(key => key !== "email" && key !== "password"))
        fail(400, "Invalid login data");
    req.credentials = { email: email.trim().toLowerCase(), password };
    next();
};
