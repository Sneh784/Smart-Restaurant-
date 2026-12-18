const express = require("express");
const cors = require("cors");
const tables = require("./modules/table/table.routes");
const errors = require("./middleware/error.middleware");

module.exports = (db, config = process.env) => {
    const app = express();
    if (config.TRUSTED_PROXY_IP) app.set("trust proxy", config.TRUSTED_PROXY_IP);
    app.use(cors());
    app.use(express.json());
    app.use("/api/superadmin", require("./modules/super-admin/superAdmin.routes")(db, config));
    app.use("/api", tables(db, config));
    app.use(errors);
    return app;
};
