const express = require("express");
const mongoose = require("mongoose");
const User = require("../Models/User");
const { requireAuth } = require("../Middleware/authMiddleware");
const { hashPassword, verifyPassword, signToken } = require("../utils/authUtils");
const { emailPattern, mobilePattern, passwordError, parseAddress } = require("../utils/validators");
const { makeUploader, removeUploads, publicPath } = require("../utils/upload");

const router = express.Router();
const avatarUpload = makeUploader("avatars", 1);

const format = (u) => ({
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    mobile: u.mobile || "",
    city: u.city || "",
    bio: u.bio || "",
    profilePicture: u.profilePicture || "",
    addresses: u.addresses || [],
    createdAt: u.createdAt
});

router.use(requireAuth);

router.get("/", async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.json({ user: format(user) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load profile" });
    }
});

router.put("/", async (req, res) => {
    try {
        const { name, email, mobile = "", city = "", bio = "" } = req.body || {};
        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
            return res.status(400).json({ message: "Name must be between 2 and 80 characters" });
        }
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }
        const m = typeof mobile === "string" ? mobile.trim() : "";
        if (m && !mobilePattern.test(m)) {
            return res.status(400).json({ message: "Please enter a valid mobile number (7–18 digits)" });
        }
        const b = typeof bio === "string" ? bio.trim() : "";
        if (b.length > 300) return res.status(400).json({ message: "Bio must be 300 characters or fewer" });

        if (await User.findOne({ email: normalizedEmail, _id: { $ne: req.user.id } })) {
            return res.status(400).json({ message: "Email is already in use by another account" });
        }

        const updated = await User.findByIdAndUpdate(
            req.user.id,
            { name: name.trim(), email: normalizedEmail, mobile: m, city: typeof city === "string" ? city.trim() : "", bio: b },
            { new: true, runValidators: true }
        ).select("-password");
        if (!updated) return res.status(404).json({ message: "User not found" });
        return res.json({ message: "Profile updated successfully", token: signToken(updated), user: format(updated) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update profile" });
    }
});

router.put("/change-password", async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};
        if (typeof currentPassword !== "string" || !currentPassword || typeof newPassword !== "string" || !newPassword) {
            return res.status(400).json({ message: "Current and new password are required" });
        }
        const pwError = passwordError(newPassword);
        if (pwError) return res.status(400).json({ message: pwError.replace("Password", "New password") });
        if (currentPassword === newPassword) {
            return res.status(400).json({ message: "New password must be different from the current password" });
        }
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });
        if (!(await verifyPassword(currentPassword, user.password))) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }
        user.password = await hashPassword(newPassword);
        await user.save();
        return res.json({ message: "Password changed successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to change password" });
    }
});

/* ---- Profile picture: multipart upload, field name "avatar" ---- */
router.post(
    "/picture",
    (req, res, next) =>
        avatarUpload.single("avatar")(req, res, (err) => {
            if (err) {
                const msg = err.code === "LIMIT_FILE_SIZE" ? "Image must be 3 MB or smaller" : err.message;
                return res.status(400).json({ message: msg });
            }
            return next();
        }),
    async (req, res) => {
        try {
            if (!req.file) return res.status(400).json({ message: "Please choose an image" });
            const user = await User.findById(req.user.id);
            if (!user) return res.status(404).json({ message: "User not found" });
            removeUploads([user.profilePicture]);
            user.profilePicture = publicPath("avatars", req.file);
            await user.save();
            return res.json({ message: "Profile picture updated", user: format(user) });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: "Failed to update picture" });
        }
    }
);

router.delete("/picture", async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });
        removeUploads([user.profilePicture]);
        user.profilePicture = "";
        await user.save();
        return res.json({ message: "Profile picture removed", user: format(user) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to remove picture" });
    }
});

/* ---- Saved delivery addresses ---- */
router.get("/addresses", async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("addresses");
        return res.json({ addresses: user ? user.addresses : [] });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load addresses" });
    }
});

router.post("/addresses", async (req, res) => {
    try {
        const parsed = parseAddress(req.body);
        if (parsed.error) return res.status(400).json({ message: parsed.error });
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });
        if (user.addresses.length >= 10) return res.status(400).json({ message: "You can save up to 10 addresses" });
        const makeDefault = user.addresses.length === 0 || !!(req.body && req.body.isDefault);
        if (makeDefault) user.addresses.forEach((a) => { a.isDefault = false; });
        user.addresses.push({ ...parsed.value, isDefault: makeDefault });
        await user.save();
        return res.status(201).json({ message: "Address saved", addresses: user.addresses });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to save address" });
    }
});

router.put("/addresses/:addressId", async (req, res) => {
    try {
        const parsed = parseAddress(req.body);
        if (parsed.error) return res.status(400).json({ message: parsed.error });
        const user = await User.findById(req.user.id);
        const addr = user && mongoose.isValidObjectId(req.params.addressId) ? user.addresses.id(req.params.addressId) : null;
        if (!addr) return res.status(404).json({ message: "Address not found" });
        addr.set(parsed.value);
        if (req.body && req.body.isDefault) {
            user.addresses.forEach((a) => { a.isDefault = String(a._id) === String(addr._id); });
        }
        await user.save();
        return res.json({ message: "Address updated", addresses: user.addresses });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update address" });
    }
});

router.delete("/addresses/:addressId", async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        const addr = user && mongoose.isValidObjectId(req.params.addressId) ? user.addresses.id(req.params.addressId) : null;
        if (!addr) return res.status(404).json({ message: "Address not found" });
        const wasDefault = addr.isDefault;
        addr.deleteOne();
        if (wasDefault && user.addresses.length) user.addresses[0].isDefault = true;
        await user.save();
        return res.json({ message: "Address deleted", addresses: user.addresses });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to delete address" });
    }
});

module.exports = router;
