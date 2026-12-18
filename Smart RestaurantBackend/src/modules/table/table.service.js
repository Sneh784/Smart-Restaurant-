const model = require("./table.model");
const { generate, render } = require("../../utils/generateQR");
const { fail } = require("../../middleware/error.middleware");

function checkBranch(user, data) {
    if (user.branch && data.branch_id && user.branch !== data.branch_id)
        fail(403, "Branch outside token scope");
}

function details({ past_due, ...code }) {
    if (past_due) code.status = "expired";
    return code;
}

module.exports = (db, menuUrl) => ({
    list(user, filters) {
        checkBranch(user, filters);
        return model.list(db, user, filters);
    },

    get: (user, id) => model.table(db, user, id),

    create(user, data) {
        checkBranch(user, data);
        return model.transaction(db, async conn => {
            await model.branch(conn, user, data.branch_id);
            const table = await model.insert(conn, user, data);
            const code = await generate(menuUrl);
            await model.saveQR(conn, table, code, true);
            const qr_code = details(await model.qr(conn, table));
            return { table, qr_code, image_base64: code.image_base64 };
        });
    },

    update(user, id, data) {
        checkBranch(user, data);
        return model.transaction(db, async conn => {
            const table = await model.table(conn, user, id, true);
            if (data.branch_id && String(table.branch_id) !== data.branch_id)
                fail(409, "Cannot transfer a table between branches");
            await model.update(conn, table, data);
            if (data.status === "inactive") await model.setStatus(conn, table, "revoked");
            return model.table(conn, user, id);
        });
    },

    async qr(user, id, image = false) {
        const table = await model.table(db, user, id);
        const code = details(await model.qr(db, table));
        if (!image) return code;
        if (!code.destination_url) fail(409, "Regenerate QR before rendering");
        return render(code.destination_url);
    },

    changeQR(user, id, action) {
        return model.transaction(db, async conn => {
            const table = await model.table(conn, user, id, true);
            const code = details(await model.qr(conn, table, true));
            if (action !== "revoke" && table.status === "inactive") fail(409, "Inactive table");
            if (action === "regenerate") {
                await model.saveQR(conn, table, await generate(menuUrl), false);
            } else {
                if (action === "reactivate" && code.status === "expired") fail(409, "Expired QR");
                if (code.status !== "expired")
                    await model.setStatus(conn, table, action === "revoke" ? "revoked" : "active");
            }
            return details(await model.qr(conn, table));
        });
    },

    scan(token) {
        if (!/^[a-f0-9]{64}$/.test(token)) fail(400, "Invalid QR token");
        return model.scan(db, token);
    }
});
