const User = require("../Models/User");
const Product = require("../Models/Product");
const Bid = require("../Models/Bid");
const Cart = require("../Models/Cart");
const { hashPassword } = require("./authUtils");

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// [slug, name, category, emoji, type, price, stockOrIncrement, endsInMs, description, bids[]]
const CATALOG = [
    ["film-camera", "Vintage 35mm Film Camera", "Vintage", "📷", "auction", 2500, 100, 3 * HOUR, "Fully working 1980s rangefinder with leather case and a fresh roll of film. A collector's favourite.", [2600, 2800, 3100]],
    ["sneakers", "Limited Edition Sneakers (UK 9)", "Fashion", "👟", "auction", 4000, 250, 26 * HOUR, "Deadstock colourway, never worn, original box and laces included.", [4000, 4500]],
    ["cricket-bat", "Signed Cricket Bat", "Collectibles", "🏏", "auction", 6000, 500, 50 * HOUR, "English willow bat signed by the college team captain. Comes with a certificate of authenticity.", []],
    ["retro-console", "Retro Gaming Console + 2 Controllers", "Gaming", "🎮", "auction", 3500, 200, 5 * HOUR, "Plug-and-play console with 400 built-in classic games. Lightly used.", [3500, 3700]],
    ["keyboard", "Custom Mechanical Keyboard", "Electronics", "⌨️", "auction", 2200, 100, 25 * MIN, "Hot-swappable 75% board with tactile switches and PBT keycaps. Ending soon!", [2200, 2300, 2400, 2600]],
    ["guitar", "Acoustic Guitar (Beginner Friendly)", "Music", "🎸", "auction", 5000, 250, 4 * 24 * HOUR, "Spruce top acoustic with gig bag, spare strings and a tuner.", []],
    ["wrist-watch", "Classic Analog Wrist Watch", "Vintage", "⌚", "auction", 3000, 150, 8 * HOUR, "Stainless steel, sapphire glass, 50m water resistant. Runs perfectly.", [3150]],
    ["brass-lamp", "Antique Brass Table Lamp", "Home Decor", "🪔", "auction", 1200, 50, 12 * HOUR, "Hand-polished brass lamp with a warm glow – a statement piece for any hostel desk.", []],
    ["headphones", "Wireless Noise-Cancelling Headphones", "Electronics", "🎧", "auction", 2500, 100, 6 * HOUR, "30-hour battery, active noise cancelling, foldable. Includes carry pouch.", [2500, 2700, 2900]],
    ["backpack", "Campus Pro Backpack 30L", "Accessories", "🎒", "fixed", 1299, 25, 0, "Water-resistant backpack with a padded 15.6\" laptop sleeve and anti-theft pocket.", []],
    ["calculator", "Scientific Calculator fx-991", "Electronics", "🧮", "fixed", 949, 40, 0, "552 functions with a natural textbook display. Exam approved.", []],
    ["desk-lamp", "LED Study Desk Lamp", "Home Decor", "💡", "fixed", 799, 22, 0, "Rechargeable lamp with 3 colour modes, touch dimming and a flexible neck.", []],
    ["mug-set", "Handmade Ceramic Mug Set (2)", "Home Decor", "☕", "fixed", 599, 30, 0, "Two hand-glazed stoneware mugs. Microwave and dishwasher safe.", []],
    ["mouse", "Silent Wireless Mouse", "Electronics", "🖱️", "fixed", 599, 35, 0, "2.4GHz silent-click mouse with adjustable DPI.", []],
    ["sketchbook", "Sketchbook & Pencil Set", "Stationery", "✏️", "fixed", 449, 60, 0, "120 GSM acid-free paper with a 12-piece graphite pencil set.", []],
    ["yoga-mat", "Anti-Slip Yoga Mat 6mm", "Fitness", "🧘", "fixed", 699, 18, 0, "Extra-thick, non-slip mat with carry strap.", []],
    ["speaker", "Portable Bluetooth Speaker", "Electronics", "🔊", "fixed", 1499, 12, 0, "Waterproof speaker with deep bass and 12-hour playtime.", []]
];

async function upsertUser({ name, email, password, role = "user" }) {
    let u = await User.findOne({ email });
    if (!u) u = await User.create({ name, email, role, password: await hashPassword(password) });
    return u;
}

async function seedProducts(users) {
    const [admin, seller, rahul, priya] = users;
    const bidders = [rahul, priya];
    for (const [slug, name, category, emoji, type, price, extra, endsIn, description, bids] of CATALOG) {
        const owner = type === "auction" ? seller : slug === "backpack" || slug === "calculator" ? admin : seller;
        const doc = {
            name, category, emoji, description,
            images: [`/seed-images/${slug}-1.svg`, `/seed-images/${slug}-2.svg`],
            listingType: type,
            price,
            currentPrice: price,
            seller: owner._id,
            sellerName: owner.name
        };
        if (type === "auction") {
            doc.stock = 1;
            doc.auction = { startPrice: price, minIncrement: extra, currentBid: 0, bidCount: 0, endsAt: new Date(Date.now() + endsIn), closed: false };
        } else {
            doc.stock = extra;
        }
        const product = await Product.create(doc);

        if (bids.length) {
            let last = null;
            for (let i = 0; i < bids.length; i++) {
                const bidder = bidders[i % 2 === 0 ? 1 : 0]; // alternate Priya / Rahul, ends with Priya or Rahul
                last = bidder;
                await Bid.create({ productId: product._id, userId: bidder._id, userName: bidder.name, amount: bids[i] });
            }
            product.auction.currentBid = bids[bids.length - 1];
            product.auction.bidCount = bids.length;
            product.auction.highestBidder = last._id;
            product.auction.highestBidderName = last.name;
            product.currentPrice = bids[bids.length - 1];
            await product.save();
        }
    }
}

/**
 * Creates default accounts and demo listings. Safe to run on every start:
 * products are only added when the collection is empty (or when force=true).
 */
async function seedDatabase({ force = false } = {}) {
    const admin = await upsertUser({ name: "BidBazaar Admin", email: "admin@bidbazaar.com", password: "Admin@123", role: "admin" });
    const seller = await upsertUser({ name: "Aarav Sharma", email: "seller@bidbazaar.com", password: "Seller@123" });
    const rahul = await upsertUser({ name: "Rahul P", email: "user@bidbazaar.com", password: "User@123" });
    const priya = await upsertUser({ name: "Priya Nair", email: "priya@bidbazaar.com", password: "Priya@123" });

    if (force) {
        await Promise.all([Product.deleteMany({}), Bid.deleteMany({}), Cart.deleteMany({})]);
    }
    if ((await Product.countDocuments()) === 0) {
        await seedProducts([admin, seller, rahul, priya]);
        console.log(`Seeded ${CATALOG.length} demo listings`);
    }
}

module.exports = seedDatabase;
