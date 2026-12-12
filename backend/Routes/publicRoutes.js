const express = require("express");
const Product = require("../Models/Product");
const Bid = require("../Models/Bid");
const User = require("../Models/User");
const { closeDueAuctions } = require("../utils/auctions");

const router = express.Router();

// Public data for the landing page (no login needed, no personal data exposed)
router.get("/landing", async (req, res) => {
    try {
        await closeDueAuctions().catch(() => {});
        const [auctions, categories, liveAuctions, totalBids, items, members] = await Promise.all([
            Product.find({ listingType: "auction", "auction.closed": false })
                .sort({ "auction.endsAt": 1 })
                .limit(8)
                .select("name category emoji images currentPrice auction.endsAt auction.bidCount auction.minIncrement")
                .lean(),
            Product.distinct("category"),
            Product.countDocuments({ listingType: "auction", "auction.closed": false }),
            Bid.countDocuments(),
            Product.countDocuments(),
            User.countDocuments()
        ]);
        return res.json({
            auctions,
            categories: categories.sort(),
            stats: { liveAuctions, totalBids, items, members }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load landing data" });
    }
});

module.exports = router;
