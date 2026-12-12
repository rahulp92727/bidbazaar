const mongoose = require("mongoose");

/**
 * A listing is either:
 *  - "fixed"   : normal e-commerce item (price + stock, goes through the cart)
 *  - "auction" : users place bids until endsAt; the highest bidder wins and the
 *                item is placed in their cart at the winning price.
 * `currentPrice` is what the UI shows & sorts by (price, or the current bid).
 */
const productSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 120 },
        description: { type: String, default: "", trim: true, maxlength: 2000 },
        category: { type: String, required: true, trim: true, maxlength: 60 },
        images: { type: [String], default: [] },
        emoji: { type: String, default: "🛍️" },
        listingType: { type: String, enum: ["fixed", "auction"], default: "fixed" },
        price: { type: Number, required: true, min: 0 }, // fixed price OR auction starting price
        currentPrice: { type: Number, required: true, min: 0 },
        stock: { type: Number, required: true, min: 0, default: 1 },
        seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        sellerName: { type: String, default: "" },
        auction: {
            startPrice: { type: Number, default: 0 },
            minIncrement: { type: Number, default: 10 },
            currentBid: { type: Number, default: 0 },
            bidCount: { type: Number, default: 0 },
            highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
            highestBidderName: { type: String, default: "" },
            endsAt: { type: Date },
            closed: { type: Boolean, default: false }
        }
    },
    { timestamps: true }
);

productSchema.index({ name: "text" });
productSchema.index({ listingType: 1, "auction.closed": 1, "auction.endsAt": 1 });

module.exports = mongoose.model("Product", productSchema);
