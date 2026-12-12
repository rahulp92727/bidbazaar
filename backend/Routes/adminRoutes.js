const express = require("express");
const mongoose = require("mongoose");
const Order = require("../Models/Order");
const User = require("../Models/User");
const Product = require("../Models/Product");
const applyStatus = require("../utils/orderStatus");
const { requireAuth, requireAdmin } = require("../Middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get("/overview", async (req, res) => {
    try {
        const [orders, users, productCount, lowStock] = await Promise.all([
            Order.find().sort({ createdAt: -1 }).lean(),
            User.find({}, { password: 0, profilePicture: 0 }).sort({ createdAt: -1 }).lean(),
            Product.countDocuments(),
            Product.countDocuments({ stock: { $lte: 5 } })
        ]);

        const active = orders.filter((o) => o.status !== "Cancelled");
        const totalRevenue = active.reduce((s, o) => s + o.totalAmount, 0);
        const totalUnitsSold = active.reduce(
            (s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0),
            0
        );

        return res.json({
            stats: {
                totalRevenue,
                totalOrders: orders.length,
                deliveredOrders: orders.filter((o) => o.status === "Delivered").length,
                pendingOrders: orders.filter(
                    (o) => !["Delivered", "Cancelled"].includes(o.status)
                ).length,
                cancelledOrders: orders.filter((o) => o.status === "Cancelled").length,
                totalUnitsSold,
                totalUsers: users.length,
                totalProducts: productCount,
                lowStock
            },
            orders,
            users
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load admin overview" });
    }
});

router.patch("/orders/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Order not found" });
        }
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

module.exports = router;
