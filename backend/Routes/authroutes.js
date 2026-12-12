const express = require("express");
const User = require("../Models/User");
const { hashPassword, verifyPassword, signToken } = require("../utils/authUtils");
const { emailPattern, passwordError } = require("../utils/validators");
const { requireAuth } = require("../Middleware/authMiddleware");

const router = express.Router();

const publicUser = (u) => ({
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    mobile: u.mobile || "",
    city: u.city || "",
    bio: u.bio || "",
    profilePicture: u.profilePicture || ""
});

router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }
        if (name.trim().length < 2 || name.trim().length > 80) {
            return res.status(400).json({ message: "Name must be between 2 and 80 characters" });
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }
        const pwError = passwordError(password);
        if (pwError) return res.status(400).json({ message: pwError });

        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(400).json({ message: "Email already registered" });
        }

        await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: await hashPassword(password), // bcrypt
            role: "user"
        });
        return res.status(201).json({ message: "Registration successful" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password, loginType } = req.body || {};
        if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }

        const user = await User.findOne({ email: normalizedEmail });
        if (!user || !(await verifyPassword(password, user.password))) {
            return res.status(400).json({ message: "Invalid email or password" });
        }
        if (user.isBlocked) {
            return res.status(403).json({ message: "Your account has been blocked. Contact the admin." });
        }
        if (loginType === "admin" && user.role !== "admin") {
            return res.status(403).json({ message: "Access denied. This account is not an admin." });
        }
        if (loginType === "user" && user.role === "admin") {
            return res.status(403).json({ message: "Please switch to Admin Login to sign in as admin." });
        }

        return res.json({ message: "Login successful", token: signToken(user), user: publicUser(user) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
});

// JWTs are stateless: logout = client discards the token. This confirms the token was valid.
router.post("/logout", requireAuth, (req, res) => res.json({ message: "Logged out successfully" }));

module.exports = router;
