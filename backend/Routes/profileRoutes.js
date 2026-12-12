const express = require("express");
const mongoose = require("mongoose");
const User = require("../Models/User");
const { requireAuth } = require("../Middleware/authMiddleware");
const {
    hashPassword,
    verifyPassword,
    createAuthToken
} = require("../utils/authUtils");
const {
    emailPattern,
    mobilePattern,
    passwordError,
    parseAddress
} = require("../utils/validators");

const router = express.Router();

function formatUserProfile(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || "user",
        mobile: user.mobile || "",
        address: user.address || "",
        usn: user.usn || "",
        department: user.department || "",
        bio: user.bio || "",
        profilePicture: user.profilePicture || "",
        addresses: user.addresses || [],
        createdAt: user.createdAt
    };
}

router.use(requireAuth);

router.get("/", async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.json({ user: formatUserProfile(user) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load profile" });
    }
});

router.put("/", async (req, res) => {
    try {
        const {
            name,
            email,
            mobile = "",
            address = "",
            usn = "",
            department = "",
            bio = ""
        } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({ message: "Full name is required" });
        }
        if (name.trim().length < 2 || name.trim().length > 80) {
            return res.status(400).json({ message: "Name must be between 2 and 80 characters" });
        }
        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({ message: "Email address is required" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }

        const trimmedMobile = typeof mobile === "string" ? mobile.trim() : "";
        if (trimmedMobile && !mobilePattern.test(trimmedMobile)) {
            return res.status(400).json({
                message: "Please enter a valid mobile number (7–18 digits)"
            });
        }

        const trimmedAddress = typeof address === "string" ? address.trim() : "";
        const trimmedUsn = typeof usn === "string" ? usn.trim() : "";
        const trimmedDepartment = typeof department === "string" ? department.trim() : "";
        const trimmedBio = typeof bio === "string" ? bio.trim() : "";

        if (trimmedUsn && !/^[A-Za-z0-9]{6,20}$/.test(trimmedUsn)) {
            return res.status(400).json({
                message: "USN must be 6–20 letters/digits with no spaces"
            });
        }
        if (trimmedBio.length > 300) {
            return res.status(400).json({ message: "Bio must be 300 characters or fewer" });
        }

        const existingWithEmail = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: req.user.id }
        });
        if (existingWithEmail) {
            return res.status(400).json({ message: "Email is already in use by another account" });
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            {
                name: name.trim(),
                email: normalizedEmail,
                mobile: trimmedMobile,
                address: trimmedAddress,
                usn: trimmedUsn,
                department: trimmedDepartment,
                bio: trimmedBio
            },
            { new: true, runValidators: true }
        ).select("-password");

        if (!updatedUser) return res.status(404).json({ message: "User not found" });

        return res.json({
            message: "Profile updated successfully",
            token: createAuthToken(updatedUser),
            user: formatUserProfile(updatedUser)
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update profile" });
    }
});

router.put("/change-password", async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body || {};

        if (
            typeof currentPassword !== "string" || !currentPassword ||
            typeof newPassword !== "string" || !newPassword
        ) {
            return res.status(400).json({ message: "Current and new password are required" });
        }

        const pwError = passwordError(newPassword);
        if (pwError) return res.status(400).json({ message: pwError.replace("Password", "New password") });

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "New password must be different from the current password"
            });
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

// Profile picture, sent as a base64 data URL in the JSON body
router.post("/picture", async (req, res) => {
    try {
        const { profilePicture } = req.body || {};
        if (typeof profilePicture !== "string" || !profilePicture) {
            return res.status(400).json({ message: "No profile picture data provided" });
        }
        if (!/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(profilePicture)) {
            return res.status(400).json({ message: "Please upload a PNG, JPG, GIF or WEBP image" });
        }
        if (profilePicture.length > 3 * 1024 * 1024) {
            return res.status(400).json({ message: "Image is too large (max ~2 MB)" });
        }
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { profilePicture },
            { new: true }
        ).select("-password");
        if (!updatedUser) return res.status(404).json({ message: "User not found" });

        return res.json({
            message: "Profile picture updated successfully",
            token: createAuthToken(updatedUser),
            user: formatUserProfile(updatedUser)
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update picture" });
    }
});

router.delete("/picture", async (req, res) => {
    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { profilePicture: "" },
            { new: true }
        ).select("-password");
        if (!updatedUser) return res.status(404).json({ message: "User not found" });
        return res.json({
            message: "Profile picture removed",
            user: formatUserProfile(updatedUser)
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to remove picture" });
    }
});

/* ---------- Saved delivery addresses ---------- */

router.get("/addresses", async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("addresses");
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.json({ addresses: user.addresses });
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
        if (user.addresses.length >= 10) {
            return res.status(400).json({ message: "You can save up to 10 addresses" });
        }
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
        const addr = user && mongoose.isValidObjectId(req.params.addressId)
            ? user.addresses.id(req.params.addressId)
            : null;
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
        const addr = user && mongoose.isValidObjectId(req.params.addressId)
            ? user.addresses.id(req.params.addressId)
            : null;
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
