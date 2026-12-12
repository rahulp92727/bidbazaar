const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../Models/Cart");
const Product = require("../Models/Product");
const buildCartView = require("../utils/cartSummary");
const { requireAuth } = require("../Middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);

const MAX_QTY = 20;
const parseQty = (v) => {
    const q = Number.parseInt(v, 10);
    return Number.isInteger(q) && q >= 1 && q <= MAX_QTY ? q : null;
};

router.get("/", async (req, res) => {
    try {
        return res.json({ cart: await buildCartView(req.user.id) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load cart" });
    }
});

// Add a fixed-price product. Auction items enter the cart automatically when you win.
router.post("/items", async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body || {};
        if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ message: "Invalid product" });
        const qty = parseQty(quantity);
        if (!qty) return res.status(400).json({ message: `Quantity must be between 1 and ${MAX_QTY}` });

        const product = await Product.findById(productId);
        if (!product) return res.status(404).json({ message: "Product not found" });
        if (product.listingType === "auction") {
            return res.status(400).json({ message: "Auction items can't be added to the cart – place a bid instead" });
        }
        if (String(product.seller) === req.user.id) {
            return res.status(400).json({ message: "You can't buy your own listing" });
        }

        let cart = await Cart.findOne({ userId: req.user.id });
        if (!cart) cart = new Cart({ userId: req.user.id, items: [] });

        const existing = cart.items.find((i) => String(i.productId) === String(productId));
        const newQty = (existing ? existing.quantity : 0) + qty;
        if (newQty > MAX_QTY) return res.status(400).json({ message: `You can add at most ${MAX_QTY} of one item` });
        if (newQty > product.stock) {
            return res.status(400).json({ message: product.stock === 0 ? "This product is out of stock" : `Only ${product.stock} in stock` });
        }
        if (existing) existing.quantity = newQty;
        else cart.items.push({ productId, quantity: qty, source: "buy" });
        await cart.save();

        return res.status(201).json({ message: `${product.name} added to cart`, cart: await buildCartView(req.user.id) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to add to cart" });
    }
});

router.put("/items/:productId", async (req, res) => {
    try {
        const { productId } = req.params;
        const qty = parseQty((req.body || {}).quantity);
        if (!mongoose.isValidObjectId(productId) || !qty) {
            return res.status(400).json({ message: `Quantity must be between 1 and ${MAX_QTY}` });
        }
        const product = await Product.findById(productId);
        if (!product) return res.status(404).json({ message: "Product not found" });

        const cart = await Cart.findOne({ userId: req.user.id });
        const line = cart && cart.items.find((i) => String(i.productId) === productId);
        if (!line) return res.status(404).json({ message: "Item not in cart" });
        if (line.source === "auction") return res.status(400).json({ message: "Won auction items are fixed at quantity 1" });
        if (qty > product.stock) return res.status(400).json({ message: `Only ${product.stock} in stock` });

        line.quantity = qty;
        await cart.save();
        return res.json({ message: "Cart updated", cart: await buildCartView(req.user.id) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update cart" });
    }
});

router.delete("/items/:productId", async (req, res) => {
    try {
        const { productId } = req.params;
        if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ message: "Invalid product" });
        await Cart.updateOne({ userId: req.user.id }, { $pull: { items: { productId } } });
        return res.json({ message: "Item removed", cart: await buildCartView(req.user.id) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to remove item" });
    }
});

router.delete("/", async (req, res) => {
    try {
        await Cart.updateOne({ userId: req.user.id }, { $set: { items: [] } });
        return res.json({ message: "Cart cleared", cart: await buildCartView(req.user.id) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to clear cart" });
    }
});

module.exports = router;
