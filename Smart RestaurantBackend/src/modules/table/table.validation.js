const { fail } = require("../../middleware/error.middleware");

function id(value) {
    if (!(typeof value === "string" || Number.isSafeInteger(value)) ||
        !/^[1-9]\d{0,19}$/.test(value) || BigInt(value) > 18446744073709551615n)
        fail(400, "Invalid ID");
    return String(value);
}

function fields(input, allowed) {
    if (!input || typeof input !== "object" || Array.isArray(input) ||
        Object.keys(input).some(key => !allowed.includes(key)))
        fail(400, "Invalid fields");
    const data = { ...input };
    if ("branch_id" in data) data.branch_id = id(data.branch_id);
    if ("capacity" in data && (!Number.isInteger(data.capacity) || data.capacity < 1 || data.capacity > 65535))
        fail(400, "Invalid capacity");
    if ("status" in data && !["available", "occupied", "reserved", "inactive"].includes(data.status))
        fail(400, "Invalid status");
    for (const key of ["table_number", "location_description", "search"]) {
        if (!(key in data) || (key === "location_description" && data[key] === null)) continue;
        const max = key === "location_description" ? 160 : 32;
        if (typeof data[key] !== "string" || !data[key].trim() || [...data[key].trim()].length > max)
            fail(400, "Invalid " + key);
        data[key] = data[key].trim();
    }
    return data;
}

function body(input, mode) {
    const data = fields(input, mode === "status" ? ["status"] :
        ["branch_id", "table_number", "capacity", "location_description", "status"]);
    if (mode === "create" && (!data.branch_id || !data.table_number))
        fail(400, "branch_id and table_number required");
    if (!Object.keys(data).length) fail(400, "Missing fields");
    return data;
}

module.exports = { id, body, filters: query => fields(query, ["branch_id", "status", "search"]) };
