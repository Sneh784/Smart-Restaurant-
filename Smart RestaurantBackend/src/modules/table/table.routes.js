const { Router } = require("express");
const authenticate = require("../../middleware/auth.middleware");
const service = require("./table.service");
const controller = require("./table.controller");

module.exports = (db, config) => {
    const api = Router();
    const tables = Router();
    const c = controller(service(db, config.QR_MENU_URL));
    api.use((req, res, next) => {
        res.set("Cache-Control", "no-store");
        next();
    });
    api.get("/public/qr/:token", c.scan);
    api.use("/restaurant-tables", authenticate(db, config.JWT_SECRET), tables);
    tables.route("/").get(c.list).post(c.create);
    tables.route("/:id").get(c.get).put(c.update("update")).delete(c.update("delete"));
    tables.patch("/:id/status", c.update("status"));
    tables.get("/:id/qr-code", c.qr);
    tables.get("/:id/qr-code/image", c.image(false));
    tables.get("/:id/qr-code/download", c.image(true));
    tables.post("/:id/qr-code/regenerate", c.changeQR("regenerate"));
    tables.patch("/:id/qr-code/revoke", c.changeQR("revoke"));
    tables.patch("/:id/qr-code/reactivate", c.changeQR("reactivate"));
    return api;
};
