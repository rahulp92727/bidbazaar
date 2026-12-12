const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

require("dotenv").config();

const publicRoutes = require("./Routes/publicRoutes");
const authRoutes = require("./Routes/authroutes");
const profileRoutes = require("./Routes/profileRoutes");
const productRoutes = require("./Routes/productRoutes");
const bidRoutes = require("./Routes/bidRoutes");
const cartRoutes = require("./Routes/cartRoutes");
const orderRoutes = require("./Routes/orderRoutes");
const adminRoutes = require("./Routes/adminRoutes");
const seedDatabase = require("./utils/seedDatabase");
const { startAuctionSweeper } = require("./utils/auctions");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/seed-images", express.static(path.join(__dirname, "seed-images")));

app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/products", productRoutes);
app.use("/api/bids", bidRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) =>
    res.json({
        message: "BidBazaar API is running",
        database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
    })
);

app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err && err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
    if (err && err.type === "entity.too.large") return res.status(413).json({ message: "Request is too large" });
    console.error(err);
    return res.status(500).json({ message: "Server error" });
});

const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/bidbazaar";
const port = process.env.PORT || 5003;

mongoose
    .connect(mongoUri, { serverSelectionTimeoutMS: 8000 })
    .then(async () => {
        console.log("MongoDB connected:", mongoUri);
        await seedDatabase();
        startAuctionSweeper(10000); // closes finished auctions & hands items to winners
        app.listen(port, () => console.log(`BidBazaar API running on http://localhost:${port}`));
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.message);
        console.error("Make sure MongoDB is running (Compass should connect to the same URI).");
        process.exit(1);
    });
