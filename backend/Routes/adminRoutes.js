const express = require("express");
const mongoose = require("mongoose");
const Order = require("../Models/Order");
const User = require("../Models/User");
const Product = require("../Models/Product");
const Cart = require("../Models/Cart");
const Bid = require("../Models/Bid");
const applyStatus = require("../utils/orderStatus");
const { removeUploads } = require("../utils/upload");
const { requireAuth, requireAdmin } = require("../Middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/overview", async (req, res) => {
    try {
        const [orders, users, products] = await Promise.all([
            Order.find().sort({ createdAt: -1 }).lean(),
            User.find({}, { password: 0, addresses: 0 }).sort({ createdAt: -1 }).lean(),
            Product.find({}, { listingType: 1, stock: 1, "auction.closed": 1 }).lean()
        ]);
        const active = orders.filter((o) => o.status !== "Cancelled");
        const liveAuctions = products.filter((p) => p.listingType === "auction" && !p.auction.closed).length;
        return res.json({
            stats: {
                totalRevenue: active.reduce((s, o) => s + o.totalAmount, 0),
                totalOrders: orders.length,
                pendingOrders: orders.filter((o) => !["Delivered", "Cancelled"].includes(o.status)).length,
                deliveredOrders: orders.filter((o) => o.status === "Delivered").length,
                totalUsers: users.length,
                blockedUsers: users.filter((u) => u.isBlocked).length,
                totalProducts: products.length,
                liveAuctions
            },
            orders,
            users
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load admin overview" });
    }
});

/* ---- Manage users ---- */
async function loadOtherUser(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        res.status(404).json({ message: "User not found" });
        return null;
    }
    if (req.params.id === req.user.id) {
        res.status(400).json({ message: "You can't change your own account here" });
        return null;
    }
    const user = await User.findById(req.params.id);
    if (!user) {
        res.status(404).json({ message: "User not found" });
        return null;
    }
    return user;
}

router.patch("/users/:id", async (req, res) => {
    try {
        const user = await loadOtherUser(req, res);
        if (!user) return;
        const { role, isBlocked } = req.body || {};
        if (role !== undefined) {
            if (!["user", "admin"].includes(role)) return res.status(400).json({ message: "Invalid role" });
            user.role = role;
        }
        if (isBlocked !== undefined) user.isBlocked = !!isBlocked;
        await user.save();
        return res.json({ message: "User updated", user: { _id: user._id, name: user.name, email: user.email, role: user.role, isBlocked: user.isBlocked } });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update user" });
    }
});

router.delete("/users/:id", async (req, res) => {
    try {
        const user = await loadOtherUser(req, res);
        if (!user) return;
        removeUploads([user.profilePicture]);
        await Cart.deleteOne({ userId: user._id });
        await user.deleteOne();
        return res.json({ message: "User deleted" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to delete user" });
    }
});

/* ---- Orders ---- */
router.patch("/orders/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Order not found" });
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: "Order not found" });
        const err = await applyStatus(order, (req.body || {}).status);
        if (err) return res.status(400).json({ message: err });
        return res.json({ message: "Order status updated", order });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update order status" });
    }
});

/* ---- Database explorer (read-only view of the MongoDB collections) ---- */
router.get("/database", async (req, res) => {
    try {
        const models = { users: User, products: Product, bids: Bid, carts: Cart, orders: Order };
        const out = [];
        for (const [name, Model] of Object.entries(models)) {
            const [count, sample] = await Promise.all([
                Model.countDocuments(),
                Model.find({}, name === "users" ? { password: 0, profilePicture: 0 } : {}).sort({ _id: -1 }).limit(3).lean()
            ]);
            out.push({ collection: Model.collection.name, count, sample });
        }
        return res.json({
            database: mongoose.connection.name,
            host: `${mongoose.connection.host}:${mongoose.connection.port}`,
            collections: out
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to read database" });
    }
});

module.exports = router;
