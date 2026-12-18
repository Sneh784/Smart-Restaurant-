function fail(status, message) {
    throw Object.assign(new Error(message), { status, exposeMessage: true });
}

module.exports = (err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.exposeMessage) return res.status(err.status).json({ error: err.message });
    if (["ER_ACCESS_DENIED_ERROR", "ER_DBACCESS_DENIED_ERROR", "ER_HOST_NOT_PRIVILEGED",
        "ETIMEDOUT", "ECONNREFUSED", "ECONNRESET", "PROTOCOL_CONNECTION_LOST"].includes(err.code)) {
        console.error("Database connection failed", err.code);
        return res.status(503).json({ error: "Database service unavailable" });
    }
    if (err.code === "ER_DUP_ENTRY") {
        const number = err.message.includes("uq_table_number");
        return res.status(409).json({ error: number ? "Duplicate table number" : "Duplicate QR code" });
    }
    if (["ER_NO_REFERENCED_ROW_2", "ER_ROW_IS_REFERENCED_2"].includes(err.code))
        return res.status(409).json({ error: "Invalid table relationship" });
    if (err.status >= 400 && err.status < 500)
        return res.status(err.status).json({ error: "Invalid request" });
    console.error("API failure", err.code || err.name);
    res.status(500).json({ error: "Internal server error" });
};
module.exports.fail = fail;
