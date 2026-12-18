const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const { service } = require("./superAdmin.service");
const controller = require("./superAdmin.controller");
const validateSuperAdminLogin = require("./superAdmin.validation");

module.exports = (db, config) => {
    const router = Router();
    const auth = service(db, config);
    const c = controller(auth);
    const loginRateLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 5,
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests: true,
        // A database outage must not exhaust the user's login attempts.
        requestWasSuccessful: (req, res) => res.statusCode < 400 || res.statusCode === 503,
        message: { error: "Too many login attempts" }
    });
    router.use((req, res, next) => {
        res.set("Cache-Control", "no-store");
        if (config.NODE_ENV === "production" && !req.secure)
            return res.status(403).json({ error: "HTTPS required" });
        next();
    });
    router.post("/login", loginRateLimiter, validateSuperAdminLogin, c.login);
    router.get("/profile", auth.authenticateToken, auth.authorizeSuperAdmin, c.profile);
    router.post("/logout", auth.authenticateToken, auth.authorizeSuperAdmin, c.logout);
    return router;
};
