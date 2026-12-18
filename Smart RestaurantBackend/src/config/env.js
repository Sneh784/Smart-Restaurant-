const net = require("node:net");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(env) {
    const email = env.SUPERADMIN_EMAIL;
    const password = env.SUPERADMIN_PASSWORD;
    const duration = /^([1-9]\d{0,6})([smhd])$/.exec(env.JWT_EXPIRES_IN || "");
    const seconds = duration && Number(duration[1]) * ({ s: 1, m: 60, h: 3600, d: 86400 })[duration[2]];
    const checks = {
        SUPERADMIN_EMAIL: email && email.length <= 254 && emailPattern.test(email) && email === email.trim().toLowerCase(),
        SUPERADMIN_PASSWORD: password && password.trim().length >= 12 && Buffer.byteLength(password) <= 72,
        JWT_SECRET: env.JWT_SECRET?.trim().length >= 32 && env.JWT_SECRET !== password,
        JWT_EXPIRES_IN: seconds && seconds <= 604800,
        BCRYPT_SALT_ROUNDS: /^(1[0-5])$/.test(env.BCRYPT_SALT_ROUNDS),
        SUPERADMIN_TENANT_ID: !env.SUPERADMIN_TENANT_ID || /^[1-9]\d{0,19}$/.test(env.SUPERADMIN_TENANT_ID),
        TRUSTED_PROXY_IP: !env.TRUSTED_PROXY_IP || net.isIP(env.TRUSTED_PROXY_IP)
    };
    for (const [key, valid] of Object.entries(checks)) {
        if (!valid) throw new Error("Missing or invalid " + key);
    }
    return env;
}

module.exports = { validate, emailPattern };
