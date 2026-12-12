const express = require("express");
const User = require("../Models/User");
const {
    hashPassword,
    verifyPassword,
    createAuthToken
} = require("../utils/authUtils");

const { emailPattern, passwordError } = require("../utils/validators");
const { requireAuth } = require("../Middleware/authMiddleware");

const router = express.Router();

router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email"
            });
        }

        if (name.trim().length < 2 || name.trim().length > 80) {
            return res.status(400).json({
                message: "Name must be between 2 and 80 characters"
            });
        }

        const pwError = passwordError(password);
        if (pwError) {
            return res.status(400).json({ message: pwError });
        }

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        const passwordHash = await hashPassword(password);
        await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: passwordHash,
            role: "user"
        });

        return res.status(201).json({
            message: "Registration successful"
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password, loginType } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password ||
            password.length > 128
        ) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email"
            });
        }

        const user = await User.findOne({ email: normalizedEmail });
        if (!user || !(await verifyPassword(password, user.password))) {
            return res.status(400).json({
                message: "Invalid email or password"
            });
        }

        const userRole = user.role || "user";
        if (loginType === "admin" && userRole !== "admin") {
            return res.status(403).json({
                message: "Access denied. This account is not an admin."
            });
        }
        if (loginType === "user" && userRole === "admin") {
            return res.status(403).json({
                message: "Please switch to Admin Login to sign in as admin."
            });
        }

        const token = createAuthToken({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: userRole
        });

        return res.json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: userRole,
                mobile: user.mobile || "",
                address: user.address || "",
                usn: user.usn || "",
                department: user.department || "",
                bio: user.bio || "",
                profilePicture: user.profilePicture || ""
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
});

// Sessions are stateless bearer tokens, so logout is completed client-side
// (token removed). This endpoint lets the client confirm the token was valid.
router.post("/logout", requireAuth, (req, res) => {
    return res.json({ message: "Logged out successfully" });
});

module.exports = router;
