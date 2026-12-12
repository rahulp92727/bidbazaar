const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const SALT_ROUNDS = 10;

const hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);
const verifyPassword = (password, hash) => bcrypt.compare(password, hash || "");

function signToken(user) {
    return jwt.sign(
        { id: String(user._id), role: user.role },
        process.env.JWT_SECRET || "bidbazaar_dev_secret",
        { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );
}

function verifyToken(token) {
    try {
        return jwt.verify(token, process.env.JWT_SECRET || "bidbazaar_dev_secret");
    } catch {
        return null;
    }
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken };
