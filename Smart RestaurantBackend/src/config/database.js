const mysql = require("mysql2");
require("dotenv").config();

const db = mysql.createPool({
    port: Number(process.env.DB_PORT || 3306),
    supportBigNumbers: true,
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10
});

db.getConnection((err, connection) => {
    if (err) {
        console.error("Database connection failed:", err.code);
        if (err.code === "ER_ACCESS_DENIED_ERROR")
            console.error("Check MySQL username, password and remote IP permissions before retrying.");
        return;
    }

    console.log("MySQL Connected Successfully!");
    connection.release();
});

module.exports = db.promise();
