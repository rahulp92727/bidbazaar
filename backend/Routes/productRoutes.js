const express = require("express");
const mongoose = require("mongoose");
const Product = require("../Models/Product");
const { requireAuth } = require("../Middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);

const SORTS = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    name_asc: { name: 1 },
    newest: { createdAt: -1 }
};

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseProduct(body, partial = false) {
    const out = {};
    const errors = [];

    if (!partial || body.name !== undefined) {
        const name = typeof body.name === "string" ? body.name.trim() : "";
        if (!name) errors.push("Product name is required");
        else if (name.length > 120) errors.push("Product name is too long");
        out.name = name;
    }
    if (!partial || body.category !== undefined) {
        const category = typeof body.category === "string" ? body.category.trim() : "";
        if (!category) errors.push("Category is required");
        out.category = category;
    }
    if (!partial || body.price !== undefined) {
        const price = Number(body.price);
        if (!Number.isFinite(price) || price < 0 || price > 10000000) {
            errors.push("Price must be a valid positive number");
        }
        out.price = price;
    }
    if (!partial || body.stock !== undefined) {
        const stock = Number(body.stock);
        if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
            errors.push("Stock must be a whole number (0 or more)");
        }
        out.stock = stock;
    }
    if (body.description !== undefined) {
        const d = typeof body.description === "string" ? body.description.trim() : "";
        if (d.length > 1000) errors.push("Description must be 1000 characters or fewer");
        out.description = d;
    }
    if (body.icon !== undefined) {
        out.icon = (typeof body.icon === "string" && body.icon.trim()) || "🛍️";
    }
    if (body.imageUrl !== undefined) {
        const url = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
        if (url && !/^https?:\/\//i.test(url)) {
            errors.push("Image URL must start with http:// or https://");
        }
        out.imageUrl = url;
    }
    return { out, error: errors[0] || "" };
}

// List with search / filter / sort
router.get("/", async (req, res) => {
    try {
        const { q = "", category = "", sort = "newest" } = req.query;
        const filter = {};
        if (typeof q === "string" && q.trim()) {
            filter.name = { $regex: escapeRegex(q.trim()), $options: "i" };
        }
        if (typeof category === "string" && category && category !== "All") {
            filter.category = category;
        }
        const products = await Product.find(filter)
            .sort(SORTS[sort] || SORTS.newest)
            .lean();
        return res.json({ products });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load products" });
    }
});

router.get("/categories", async (req, res) => {
    try {
        const categories = (await Product.distinct("category")).sort();
        return res.json({ categories });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load categories" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ message: "Product not found" });
        }
        const product = await Product.findById(req.params.id).lean();
        if (!product) return res.status(404).json({ message: "Product not found" });
        return res.json({ product });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load product" });
    }
});

router.post("/", async (req, res) => {
    try {
        const { out, error } = parseProduct(req.body || {});
        if (error) return res.status(400).json({ message: error });
        const product = await Product.create({ ...out, createdBy: req.user.id });
        return res.status(201).json({ message: "Product added", product });
    } catch (error) {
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
    const isOwner = product.createdBy && String(product.createdBy) === req.user.id;
    if (req.user.role !== "admin" && !isOwner) {
        res.status(403).json({ message: "You can only change products you added" });
        return null;
    }
    return product;
}

router.put("/:id", async (req, res) => {
    try {
        const product = await loadEditable(req, res);
        if (!product) return;
        const { out, error } = parseProduct(req.body || {}, true);
        if (error) return res.status(400).json({ message: error });
        Object.assign(product, out);
        await product.save();
        return res.json({ message: "Product updated", product });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update product" });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const product = await loadEditable(req, res);
        if (!product) return;
        await product.deleteOne();
        return res.json({ message: "Product deleted" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to delete product" });
    }
});

module.exports = router;
