const { randomBytes } = require("node:crypto");
const QRCode = require("qrcode");

const render = url => QRCode.toBuffer(url, { type: "png", width: 512, margin: 4 });

async function generate(base) {
    const url = new URL(base);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password)
        throw new Error("Invalid QR_MENU_URL");
    const token = randomBytes(32).toString("hex");
    url.searchParams.set("token", token);
    if (url.href.length > 2048) throw new Error("QR_MENU_URL too long");
    const png = await render(url.href);
    return { token, destination_url: url.href, image_base64: png.toString("base64") };
}

module.exports = { generate, render };
