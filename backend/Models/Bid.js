const mongoose = require("mongoose");

const bidSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        userName: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Bid", bidSchema);
