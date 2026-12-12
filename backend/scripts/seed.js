// Usage: npm run seed   → wipes products/bids/carts and re-creates fresh demo auctions
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const seedDatabase = require("../utils/seedDatabase");

mongoose
    .connect(process.env.MONGO_URI || "mongodb://localhost:27017/bidbazaar")
    .then(() => seedDatabase({ force: true }))
    .then(() => {
        console.log("Database reset with fresh demo data.");
        return mongoose.disconnect();
    })
    .catch((e) => {
        console.error(e.message);
        process.exit(1);
    });
