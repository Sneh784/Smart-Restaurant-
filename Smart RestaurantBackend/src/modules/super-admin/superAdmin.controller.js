module.exports = service => ({
    async login(req, res) {
        const data = await service.login(req.credentials);
        res.json({ success: true, message: "Super Admin login successful", data });
    },
    profile(req, res) {
        res.json({ success: true, data: service.profile });
    },
    async logout(req, res) {
        await service.logout(req.claims);
        res.json({ success: true, message: "Logged out" });
    }
});
