const express = require("express");
const mongoose = require("mongoose");
const Product = require("../Models/Product");
const Bid = require("../Models/Bid");
const User = require("../Models/User");
const { requireAuth } = require("../Middleware/authMiddleware");
const { makeUploader, removeUploads, publicPath } = require("../utils/upload");
const { closeAuctionIfDue, closeDueAuctions } = require("../utils/auctions");

const router = express.Router();
router.use(requireAuth);

const MAX_IMAGES = 5;
const AUCTION_EXTEND_MS = 2 * 60 * 1000; // anti-sniping window
const upload = makeUploader("products", MAX_IMAGES);

const uploadImages = (req, res, next) =>
    upload.array("images", MAX_IMAGES)(req, res, (err) => {
        if (err) {
            const msg = err.code === "LIMIT_FILE_SIZE" ? "Each image must be 3 MB or smaller" : err.message;
            return res.status(400).json({ message: msg });
        }
        return next();
    });

const SORTS = {
    price_asc: { currentPrice: 1 },
    price_desc: { currentPrice: -1 },
    ending_soon: { "auction.endsAt": 1 },
    most_bids: { "auction.bidCount": -1 },
    newest: { createdAt: -1 }
};

const escapeRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Adds derived fields the UI needs. */
function toClient(doc) {
    const p = doc.toObject ? doc.toObject() : doc;
    if (p.listingType === "auction") {
        const a = p.auction || {};
        p.minNextBid = a.bidCount > 0 ? a.currentBid + a.minIncrement : a.startPrice;
        p.ended = !!a.closed || (a.endsAt && new Date(a.endsAt).getTime() <= Date.now());
    } else {
        p.ended = p.stock <= 0;
    }
    return p;
}

function parseBody(body, existing) {
    const errors = [];
    const out = {};
    const str = (v) => (typeof v === "string" ? v.trim() : "");

    if (!existing || body.name !== undefined) {
        out.name = str(body.name);
        if (!out.name) errors.push("Product name is required");
        else if (out.name.length > 120) errors.push("Product name is too long");
    }
    if (!existing || body.category !== undefined) {
        out.category = str(body.category);
        if (!out.category) errors.push("Category is required");
    }
    if (body.description !== undefined) {
        out.description = str(body.description);
        if (out.description.length > 2000) errors.push("Description must be 2000 characters or fewer");
    }
    if (body.emoji !== undefined) out.emoji = str(body.emoji) || "🛍️";

    const type = existing ? existing.listingType : str(body.listingType) || "fixed";
    if (!["fixed", "auction"].includes(type)) errors.push("Invalid listing type");
    out.listingType = type;

    if (!existing || body.price !== undefined) {
        const price = Number(body.price);
        if (!Number.isFinite(price) || price < 1 || price > 10000000) errors.push("Enter a valid price (₹1 or more)");
        out.price = price;
    }
    if (type === "fixed" && (!existing || body.stock !== undefined)) {
        const stock = Number(body.stock);
        if (!Number.isInteger(stock) || stock < 0 || stock > 100000) errors.push("Stock must be a whole number (0 or more)");
        out.stock = stock;
    }
    if (type === "auction") {
        if (!existing || body.minIncrement !== undefined) {
            const inc = Number(body.minIncrement || 10);
            if (!Number.isFinite(inc) || inc < 1 || inc > 1000000) errors.push("Minimum increment must be at least ₹1");
            out.minIncrement = inc;
        }
        if (!existing) {
            const minutes = Number(body.durationMinutes);
            if (!Number.isFinite(minutes) || minutes < 1 || minutes > 43200) {
                errors.push("Auction duration must be between 1 minute and 30 days");
            }
            out.durationMinutes = minutes;
        }
    }
    return { out, error: errors[0] || "" };
}

/* ---------- Browse: search / filter / sort ---------- */
router.get("/", async (req, res) => {
    try {
        await closeDueAuctions().catch(() => {});
        const { q = "", category = "", sort = "newest", type = "all", status = "live" } = req.query;
        const and = [];
        if (typeof q === "string" && q.trim()) and.push({ name: { $regex: escapeRegex(q.trim()), $options: "i" } });
        if (typeof category === "string" && category && category !== "All") and.push({ category });
        if (type === "auction" || type === "fixed") and.push({ listingType: type });
        if (sort === "ending_soon") and.push({ listingType: "auction" });
        if (status === "live") {
            and.push({ $or: [{ listingType: "fixed", stock: { $gt: 0 } }, { listingType: "auction", "auction.closed": false }] });
        } else if (status === "ended") {
            and.push({ $or: [{ listingType: "fixed", stock: 0 }, { listingType: "auction", "auction.closed": true }] });
        }
        const filter = and.length ? { $and: and } : {};
        const products = await Product.find(filter).sort(SORTS[sort] || SORTS.newest);
        return res.json({ products: products.map(toClient) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load products" });
    }
});

router.get("/categories", async (req, res) => {
    try {
        return res.json({ categories: (await Product.distinct("category")).sort() });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load categories" });
    }
});

router.get("/mine", async (req, res) => {
    try {
        await closeDueAuctions().catch(() => {});
        const products = await Product.find({ seller: req.user.id }).sort({ createdAt: -1 });
        return res.json({ products: products.map(toClient) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load your listings" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Product not found" });
        await closeAuctionIfDue(req.params.id).catch(() => {});
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: "Product not found" });
        return res.json({ product: toClient(product) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load product" });
    }
});

/* ---------- Create / update / delete ---------- */
router.post("/", uploadImages, async (req, res) => {
    const files = req.files || [];
    const cleanup = () => removeUploads(files.map((f) => publicPath("products", f)));
    try {
        const { out, error } = parseBody(req.body || {}, null);
        if (error) {
            cleanup();
            return res.status(400).json({ message: error });
        }
        const seller = await User.findById(req.user.id).select("name");
        const doc = {
            name: out.name,
            description: out.description || "",
            category: out.category,
            emoji: out.emoji || "🛍️",
            images: files.map((f) => publicPath("products", f)),
            listingType: out.listingType,
            price: out.price,
            currentPrice: out.price,
            seller: req.user.id,
            sellerName: seller ? seller.name : req.user.name
        };
        if (out.listingType === "auction") {
            doc.stock = 1;
            doc.auction = {
                startPrice: out.price,
                minIncrement: out.minIncrement,
                currentBid: 0,
                bidCount: 0,
                endsAt: new Date(Date.now() + out.durationMinutes * 60 * 1000),
                closed: false
            };
        } else {
            doc.stock = out.stock;
        }
        const product = await Product.create(doc);
        return res.status(201).json({ message: "Listing published", product: toClient(product) });
    } catch (error) {
        cleanup();
        console.error(error);
        return res.status(500).json({ message: "Failed to add product" });
    }
});

async function loadEditable(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        res.status(404).json({ message: "Product not found" });
        return null;
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
        res.status(404).json({ message: "Product not found" });
        return null;
    }
    if (req.user.role !== "admin" && String(product.seller) !== req.user.id) {
        res.status(403).json({ message: "You can only change your own listings" });
        return null;
    }
    return product;
}

router.put("/:id", uploadImages, async (req, res) => {
    const files = req.files || [];
    const newPaths = files.map((f) => publicPath("products", f));
    try {
        const product = await loadEditable(req, res);
        if (!product) return removeUploads(newPaths);

        const body = req.body || {};
        const hasBids = product.listingType === "auction" && product.auction.bidCount > 0;
        if (hasBids) {
            // Once bidding has started the terms can't change.
            for (const k of ["price", "minIncrement", "listingType"]) delete body[k];
        }
        const { out, error } = parseBody(body, product);
        if (error) {
            removeUploads(newPaths);
            return res.status(400).json({ message: error });
        }

        // Images: keep the ones the client lists, add new uploads (max 5 total)
        let keep = product.images;
        if (body.keepImages !== undefined) {
            try {
                const arr = JSON.parse(body.keepImages);
                keep = Array.isArray(arr) ? product.images.filter((i) => arr.includes(i)) : product.images;
            } catch {
                keep = product.images;
            }
        }
        if (keep.length + newPaths.length > MAX_IMAGES) {
            removeUploads(newPaths);
            return res.status(400).json({ message: `A listing can have at most ${MAX_IMAGES} images` });
        }
        removeUploads(product.images.filter((i) => !keep.includes(i)));
        product.images = [...keep, ...newPaths];

        for (const k of ["name", "category", "description", "emoji"]) if (out[k] !== undefined) product[k] = out[k];
        if (product.listingType === "fixed") {
            if (out.price !== undefined) {
                product.price = out.price;
                product.currentPrice = out.price;
            }
            if (out.stock !== undefined) product.stock = out.stock;
        } else if (!hasBids) {
            if (out.price !== undefined) {
                product.price = out.price;
                product.auction.startPrice = out.price;
                product.currentPrice = out.price;
            }
            if (out.minIncrement !== undefined) product.auction.minIncrement = out.minIncrement;
        }
        await product.save();
        return res.json({ message: "Listing updated", product: toClient(product) });
    } catch (error) {
        removeUploads(newPaths);
        console.error(error);
        return res.status(500).json({ message: "Failed to update product" });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const product = await loadEditable(req, res);
        if (!product) return;
        const liveWithBids =
            product.listingType === "auction" && !product.auction.closed && product.auction.bidCount > 0;
        if (liveWithBids && req.user.role !== "admin") {
            return res.status(400).json({ message: "You can't delete an auction that already has bids" });
        }
        removeUploads(product.images);
        await Bid.deleteMany({ productId: product._id });
        await product.deleteOne();
        return res.json({ message: "Listing deleted" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to delete product" });
    }
});

/* ---------- Bidding ---------- */
router.get("/:id/bids", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Product not found" });
        const bids = await Bid.find({ productId: req.params.id }).sort({ amount: -1, createdAt: -1 }).limit(20).lean();
        return res.json({
            bids: bids.map((b) => ({ _id: b._id, userName: b.userName, amount: b.amount, createdAt: b.createdAt, mine: String(b.userId) === req.user.id }))
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load bids" });
    }
});

router.post("/:id/bids", async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: "Product not found" });
        const amount = Number((req.body || {}).amount);
        if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) {
            return res.status(400).json({ message: "Enter a valid bid amount" });
        }

        const now = new Date();
        // Atomic: only succeeds if the auction is open, not the seller, and amount ≥ minimum next bid.
        const updated = await Product.findOneAndUpdate(
            {
                _id: id,
                listingType: "auction",
                seller: { $ne: req.user.id },
                "auction.closed": false,
                "auction.endsAt": { $gt: now },
                $expr: {
                    $gte: [
                        amount,
                        {
                            $cond: [
                                { $eq: ["$auction.bidCount", 0] },
                                "$auction.startPrice",
                                { $add: ["$auction.currentBid", "$auction.minIncrement"] }
                            ]
                        }
                    ]
                }
            },
            {
                $set: {
                    "auction.currentBid": amount,
                    "auction.highestBidder": req.user.id,
                    "auction.highestBidderName": req.user.name,
                    currentPrice: amount
                },
                $inc: { "auction.bidCount": 1 }
            },
            { new: true }
        );

        if (!updated) {
            const p = await Product.findById(id);
            if (!p || p.listingType !== "auction") return res.status(404).json({ message: "Auction not found" });
            if (String(p.seller) === req.user.id) return res.status(400).json({ message: "You can't bid on your own listing" });
            if (p.auction.closed || p.auction.endsAt <= now) return res.status(400).json({ message: "This auction has ended" });
            const min = p.auction.bidCount > 0 ? p.auction.currentBid + p.auction.minIncrement : p.auction.startPrice;
            return res.status(400).json({ message: `Your bid must be at least ₹${min}`, minNextBid: min });
        }

        await Bid.create({ productId: updated._id, userId: req.user.id, userName: req.user.name, amount });

        // Anti-sniping: a bid in the last 2 minutes extends the auction by 2 minutes.
        let extended = false;
        if (updated.auction.endsAt.getTime() - now.getTime() < AUCTION_EXTEND_MS) {
            updated.auction.endsAt = new Date(now.getTime() + AUCTION_EXTEND_MS);
            await updated.save();
            extended = true;
        }

        return res.status(201).json({
            message: extended ? "Bid placed! Auction extended by 2 minutes." : "Bid placed – you're the highest bidder!",
            product: toClient(updated)
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to place bid" });
    }
});

module.exports = router;
