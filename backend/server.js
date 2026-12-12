const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

require("dotenv").config();

const authRoutes = require("./Routes/authroutes");
const profileRoutes = require("./Routes/profileRoutes");
const productRoutes = require("./Routes/productRoutes");
const cartRoutes = require("./Routes/cartRoutes");
const orderRoutes = require("./Routes/orderRoutes");
const adminRoutes = require("./Routes/adminRoutes");
const seedDatabase = require("./utils/seedDatabase");

const app = express();

app.use(cors());
// Large limit because profile pictures are sent as base64 strings.
app.use(express.json({ limit: "5mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "StudentMart API is running",
        database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
    });
});

app.use("/api", (req, res) => {
    res.status(404).json({ message: "API route not found" });
});

// Central error handler (bad JSON, oversized body, unexpected errors).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err && err.type === "entity.parse.failed") {
        return res.status(400).json({ message: "Invalid JSON body" });
    }
    if (err && err.type === "entity.too.large") {
        return res.status(413).json({ message: "Request is too large" });
    }
    console.error(err);
    return res.status(500).json({ message: "Server error" });
});

const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/studentmart";
const port = process.env.PORT || 5002;

mongoose
    .connect(mongoUri, { serverSelectionTimeoutMS: 8000 })
    .then(async () => {
        console.log("MongoDB connected:", mongoUri);
        await seedDatabase();
        console.log("Database seed check complete");
        app.listen(port, () => {
            console.log(`Server running on http://localhost:${port}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.message);
        console.error("Make sure MongoDB is running (Compass should connect to the same URI).");
        process.exit(1);
    });
