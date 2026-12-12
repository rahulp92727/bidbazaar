const User = require("../Models/User");
const { verifyToken } = require("../utils/authUtils");

/** Verifies the JWT, then loads the user so blocks / role changes apply immediately. */
async function requireAuth(req, res, next) {
    try {
        const header = req.headers.authorization || "";
        const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
        if (!token) return res.status(401).json({ message: "Authentication required" });

        const payload = verifyToken(token);
        if (!payload) {
            return res.status(401).json({ message: "Invalid or expired session. Please login again." });
        }

        const user = await User.findById(payload.id).select("name email role isBlocked");
        if (!user) return res.status(401).json({ message: "Account no longer exists" });
        if (user.isBlocked) return res.status(403).json({ message: "Your account has been blocked by an admin" });

        req.user = { id: String(user._id), name: user.name, email: user.email, role: user.role };
        return next();
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
}

function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({ message: "Access denied. Admin privileges required." });
    }
    return next();
}

module.exports = { requireAuth, requireAdmin };
