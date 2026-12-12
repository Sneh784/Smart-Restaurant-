require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const db = require("./config/database");

const PORT = process.env.PORT || 5009;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});