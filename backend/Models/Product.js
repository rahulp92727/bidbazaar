const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 120 },
        description: { type: String, default: "", trim: true, maxlength: 1000 },
        category: { type: String, required: true, trim: true, maxlength: 60 },
        price: { type: Number, required: true, min: 0 },
        stock: { type: Number, required: true, min: 0, default: 0 },
        icon: { type: String, default: "🛍️" },
        imageUrl: { type: String, default: "", trim: true },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
    },
    { timestamps: true }
);

productSchema.index({ name: "text" });

module.exports = mongoose.model("Product", productSchema);
