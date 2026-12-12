const express = require("express");
const mongoose = require("mongoose");
const Order = require("../Models/Order");
const Product = require("../Models/Product");
const Cart = require("../Models/Cart");
const User = require("../Models/User");
const buildCartView = require("../utils/cartSummary");
const applyStatus = require("../utils/orderStatus");
const { parseAddress } = require("../utils/validators");
const { requireAuth } = require("../Middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);

const PAYMENT_METHODS = ["Cash on Delivery", "UPI", "Card"];

function newOrderNumber() {
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `SM${Date.now().toString(36).toUpperCase()}${rand}`;
}

async function releaseStock(reserved) {
    for (const r of reserved) {
        await Product.updateOne({ _id: r.productId }, { $inc: { stock: r.quantity } });
    }
}

// Place an order from the user's cart
router.post("/", async (req, res) => {
    const reserved = [];
    try {
        const { addressId, address, paymentMethod = "Cash on Delivery", saveAddress } =
            req.body || {};

        if (!PAYMENT_METHODS.includes(paymentMethod)) {
            return res.status(400).json({ message: "Invalid payment method" });
        }

        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        // Resolve delivery address (saved one, or a new one typed at checkout)
        let shipping;
        if (addressId) {
            const saved = user.addresses.id(addressId);
            if (!saved) return res.status(400).json({ message: "Selected address not found" });
            const parsed = parseAddress(saved.toObject());
            if (parsed.error) return res.status(400).json({ message: parsed.error });
            shipping = parsed.value;
        } else {
            const parsed = parseAddress(address);
            if (parsed.error) return res.status(400).json({ message: parsed.error });
            shipping = parsed.value;
        }
        delete shipping.label;

        const cart = await buildCartView(req.user.id);
        if (cart.items.length === 0) {
            return res.status(400).json({ message: "Your cart is empty" });
        }

        // Reserve stock atomically, one product at a time (rolled back on failure)
        for (const item of cart.items) {
            const result = await Product.updateOne(
                { _id: item.productId, stock: { $gte: item.quantity } },
                { $inc: { stock: -item.quantity } }
            );
            if (result.modifiedCount !== 1) {
                await releaseStock(reserved);
                return res.status(400).json({
                    message: `Sorry, "${item.name}" doesn't have enough stock. Please update your cart.`
                });
            }
            reserved.push({ productId: item.productId, quantity: item.quantity });
        }

        const now = new Date();
        const order = await Order.create({
            orderNumber: newOrderNumber(),
            userId: user._id,
            customer: { name: user.name, email: user.email, mobile: user.mobile || "" },
            shippingAddress: shipping,
            items: cart.items.map((i) => ({
                productId: i.productId,
                name: i.name,
                category: i.category,
                icon: i.icon,
                imageUrl: i.imageUrl,
                unitPrice: i.unitPrice,
                quantity: i.quantity,
                lineTotal: i.lineTotal
            })),
            subtotal: cart.subtotal,
            shippingFee: cart.shippingFee,
            totalAmount: cart.total,
            paymentMethod,
            status: "Placed",
            statusHistory: [{ status: "Placed", at: now }]
        });

        await Cart.updateOne({ userId: user._id }, { $set: { items: [] } });

        if (saveAddress && !addressId) {
            user.addresses.push({
                ...shipping,
                label: (address && address.label) || "Home",
                isDefault: user.addresses.length === 0
            });
            await user.save();
        }

        return res.status(201).json({
            message: "Order placed successfully",
            order
        });
    } catch (error) {
        console.error(error);
        await releaseStock(reserved).catch(() => {});
        return res.status(500).json({ message: "Failed to place order" });
    }
});

router.get("/my", async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .lean();
        return res.json({ orders });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load orders" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Order not found" });
        }
        const order = await Order.findById(req.params.id).lean();
        if (!order || (String(order.userId) !== req.user.id && req.user.role !== "admin")) {
            return res.status(404).json({ message: "Order not found" });
        }
        return res.json({ order });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load order" });
    }
});

// Customer cancels an order that has not shipped yet
router.patch("/:id/cancel", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Order not found" });
        }
        const order = await Order.findOne({ _id: req.params.id, userId: req.user.id });
        if (!order) return res.status(404).json({ message: "Order not found" });
        if (!["Placed", "Confirmed"].includes(order.status)) {
            return res.status(400).json({
                message: `An order that is "${order.status}" can no longer be cancelled`
            });
        }
        const err = await applyStatus(order, "Cancelled");
        if (err) return res.status(400).json({ message: err });
        return res.json({ message: "Order cancelled", order });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to cancel order" });
    }
});

module.exports = router;
