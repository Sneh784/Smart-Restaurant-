const { id, body, filters } = require("./table.validation");

module.exports = service => ({
    scan: async (req, res) => res.json(await service.scan(req.params.token)),
    list: async (req, res) => res.json(await service.list(req.user, filters(req.query))),
    create: async (req, res) => res.status(201).json(await service.create(req.user, body(req.body, "create"))),
    get: async (req, res) => res.json(await service.get(req.user, id(req.params.id))),
    update: mode => async (req, res) => {
        const data = mode === "delete" ? { status: "inactive" } : body(req.body, mode);
        res.json(await service.update(req.user, id(req.params.id), data));
    },
    qr: async (req, res) => res.json(await service.qr(req.user, id(req.params.id))),
    image: download => async (req, res) => {
        const tableId = id(req.params.id);
        const png = await service.qr(req.user, tableId, true);
        if (download) res.attachment(`table-${tableId}.png`);
        res.type("png").send(png);
    },
    changeQR: action => async (req, res) =>
        res.json(await service.changeQR(req.user, id(req.params.id), action))
});
