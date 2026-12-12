const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({
    label: { type: String, default: "Home", trim: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, default: "", trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false }
});

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true },
        role: { type: String, enum: ["user", "admin"], default: "user" },
        isBlocked: { type: Boolean, default: false },
        mobile: { type: String, default: "", trim: true },
        city: { type: String, default: "", trim: true },
        bio: { type: String, default: "", trim: true },
        profilePicture: { type: String, default: "" }, // e.g. /uploads/avatars/abc.png
        addresses: [addressSchema]
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
