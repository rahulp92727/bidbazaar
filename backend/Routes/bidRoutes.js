const express = require("express");
const Bid = require("../Models/Bid");
const Product = require("../Models/Product");
const { requireAuth } = require("../Middleware/authMiddleware");
const { closeDueAuctions } = require("../utils/auctions");

const router = express.Router();
router.use(requireAuth);

// Every auction the current user has bid on, with their live status.
router.get("/my", async (req, res) => {
    try {
        await closeDueAuctions().catch(() => {});
        const bids = await Bid.find({ userId: req.user.id }).lean();
        const best = new Map();
        for (const b of bids) {
            const key = String(b.productId);
            if (!best.has(key) || b.amount > best.get(key)) best.set(key, b.amount);
        }
        const products = await Product.find({ _id: { $in: [...best.keys()] } }).lean();
        const items = products.map((p) => {
            const mineHighest = String(p.auction.highestBidder) === req.user.id;
            let status;
            if (p.auction.closed) status = mineHighest ? "Won" : "Lost";
            else status = mineHighest ? "Winning" : "Outbid";
            return {
                product: p,
                myBid: best.get(String(p._id)),
                currentBid: p.auction.currentBid,
                status
            };
        });
        items.sort((a, b) => new Date(a.product.auction.endsAt) - new Date(b.product.auction.endsAt));
        return res.json({ bids: items });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load your bids" });
    }
});

module.exports = router;
