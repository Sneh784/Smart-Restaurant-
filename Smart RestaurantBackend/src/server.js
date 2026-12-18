require("dotenv").config();
require("./config/env").validate(process.env);
const app = require("./app")(require("./config/database"));
const port = process.env.PORT || 5009;
app.listen(port, () => console.log(`Server running on port ${port}`));
