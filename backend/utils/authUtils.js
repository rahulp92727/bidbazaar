const {
    createHmac,
    randomBytes,
    scrypt: scryptCallback,
    timingSafeEqual
} = require("node:crypto");
const { promisify } = require("node:util");

const scrypt = promisify(scryptCallback);
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function getTokenSecret() {
    return process.env.JWT_SECRET || "studentmart_fallback_dev_secret";
}

/**
 * Hashes a plaintext password using scrypt with a random 16-byte salt.
 */
async function hashPassword(password) {
    const salt = randomBytes(16).toString("base64url");
    const key = await scrypt(password, salt, 64);
    return `${salt}:${key.toString("base64url")}`;
}

/**
 * Verifies a plaintext password against a stored salt:key hash.
 */
async function verifyPassword(password, passwordHash) {
    const [salt, storedKey] = String(passwordHash || "").split(":");
    if (!salt || !storedKey) {
        return false;
    }

    const expectedKey = Buffer.from(storedKey, "base64url");
    if (expectedKey.length !== 64) {
        return false;
    }

    const actualKey = await scrypt(password, salt, 64);
    return timingSafeEqual(expectedKey, actualKey);
}

/**
 * Signs a compact HMAC-SHA256 bearer token for authenticated sessions.
 */
function createAuthToken(user) {
    const payload = {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        exp: Date.now() + TOKEN_TTL_MS
    };

    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = createHmac("sha256", getTokenSecret())
        .update(encodedPayload)
        .digest("base64url");

    return `${encodedPayload}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 bearer token and returns its payload or null.
 */
function verifyAuthToken(token) {
    const parts = String(token || "").split(".");
    if (parts.length !== 2) {
        return null;
    }

    const [encodedPayload, providedSig] = parts;
    if (!encodedPayload || !providedSig) {
        return null;
    }

    const expectedSig = createHmac("sha256", getTokenSecret())
        .update(encodedPayload)
        .digest("base64url");

    const expectedBuf = Buffer.from(expectedSig);
    const providedBuf = Buffer.from(providedSig);
    if (
        expectedBuf.length !== providedBuf.length ||
        !timingSafeEqual(expectedBuf, providedBuf)
    ) {
        return null;
    }

    try {
        const payload = JSON.parse(
            Buffer.from(encodedPayload, "base64url").toString("utf8")
        );
        if (!payload || !payload.id || !payload.role || Date.now() > payload.exp) {
            return null;
        }
        return payload;
    } catch {
        return null;
    }
}

module.exports = {
    hashPassword,
    verifyPassword,
    createAuthToken,
    verifyAuthToken
};

