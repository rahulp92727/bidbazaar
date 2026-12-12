const { verifyAuthToken } = require("../utils/authUtils");

/**
 * Validates the Bearer token from the Authorization header.
 */
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : "";

    if (!token) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    const payload = verifyAuthToken(token);
    if (!payload) {
        return res.status(401).json({
            message: "Invalid or expired session. Please login again."
        });
    }

    req.user = payload;
    return next();
}

/**
 * Restricts route access to users with the admin role.
 */
function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin privileges required."
        });
    }

    return next();
}

module.exports = {
    requireAuth,
    requireAdmin
};

