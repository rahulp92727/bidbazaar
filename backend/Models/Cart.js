const mongoose = require("mongoose");

const cartSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
        items: [
            {
                productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
                quantity: { type: Number, required: true, min: 1, max: 20 },
                // Auction wins are locked at the winning bid, qty 1, and expire if unpaid.
                source: { type: String, enum: ["buy", "auction"], default: "buy" },
                lockedPrice: { type: Number, default: null },
                expiresAt: { type: Date, default: null }
            }
        ]
    },
    { timestamps: true }
);

module.exports = mongoose.model("Cart", cartSchema);
