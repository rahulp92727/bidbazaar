const User = require("../Models/User");
const Product = require("../Models/Product");
const { hashPassword } = require("./authUtils");

const PRODUCTS = [
    { name: "Campus Pro Backpack", category: "Accessories", price: 1299, stock: 25, icon: "🎒", description: "Water-resistant 30L backpack with a padded 15.6\" laptop sleeve and anti-theft back pocket." },
    { name: "Scientific Calculator fx-991", category: "Electronics", price: 949, stock: 40, icon: "🧮", description: "552 functions, natural textbook display. Approved for most university exams." },
    { name: "Spiral Lab Notebook Pack (Set of 4)", category: "Stationery", price: 399, stock: 80, icon: "📓", description: "Four 200-page ruled spiral notebooks with a durable laminated cover." },
    { name: "6-in-1 USB-C Student Hub", category: "Electronics", price: 1499, stock: 18, icon: "🔌", description: "HDMI 4K, 2x USB-A, SD/microSD and 100W USB-C pass-through in one slim hub." },
    { name: "Wireless Optical Mouse", category: "Electronics", price: 599, stock: 35, icon: "🖱️", description: "2.4GHz silent-click mouse with adjustable DPI and a 12-month battery life." },
    { name: "Mechanical Keyboard (Blue Switch)", category: "Electronics", price: 2499, stock: 12, icon: "⌨️", description: "Compact 87-key mechanical keyboard with white backlight." },
    { name: "Noise Cancelling Headphones", category: "Electronics", price: 2999, stock: 15, icon: "🎧", description: "Over-ear Bluetooth headphones with 30-hour battery and active noise cancelling." },
    { name: "Gel Pen Set (Pack of 20)", category: "Stationery", price: 199, stock: 150, icon: "🖊️", description: "Smooth 0.5mm gel pens in assorted colours." },
    { name: "A4 Project File Folder", category: "Stationery", price: 149, stock: 90, icon: "📁", description: "Expanding 12-pocket file for assignments and printouts." },
    { name: "Highlighter Set (Pack of 6)", category: "Stationery", price: 129, stock: 120, icon: "🖍️", description: "Chisel-tip pastel highlighters that don't bleed through pages." },
    { name: "Stainless Steel Water Bottle 750ml", category: "Accessories", price: 549, stock: 60, icon: "🥤", description: "Double-wall vacuum insulated. Keeps drinks cold for 24 hours." },
    { name: "LED Study Desk Lamp", category: "Home & Hostel", price: 799, stock: 22, icon: "💡", description: "Rechargeable lamp with 3 colour modes, touch dimming and a flexible neck." },
    { name: "Hostel Bedsheet Set", category: "Home & Hostel", price: 899, stock: 30, icon: "🛏️", description: "Soft cotton single-bed sheet with pillow cover." },
    { name: "Portable Power Bank 10000mAh", category: "Electronics", price: 1199, stock: 28, icon: "🔋", description: "Slim 22.5W fast-charging power bank with dual output." },
    { name: "Data Structures & Algorithms Handbook", category: "Books", price: 449, stock: 45, icon: "📘", description: "Concise exam-ready handbook with worked examples and complexity cheat-sheets." },
    { name: "Engineering Mathematics Textbook", category: "Books", price: 599, stock: 3, icon: "📗", description: "Complete coverage of calculus, linear algebra and differential equations." },
    { name: "Department Hoodie", category: "Apparel", price: 1099, stock: 0, icon: "🧥", description: "Fleece-lined unisex hoodie with embroidered logo. Currently restocking." },
    { name: "Campus Cap", category: "Apparel", price: 299, stock: 50, icon: "🧢", description: "Adjustable cotton cap in navy." }
];

/**
 * Ensures a default admin account, a demo student and a starter product
 * catalogue exist in MongoDB so the app (and Compass) have data immediately.
 */
async function seedDatabase() {
    const adminEmail = "admin@studentmart.com";
    let adminUser = await User.findOne({ email: adminEmail });
    if (!adminUser) {
        adminUser = await User.create({
            name: "Store Admin",
            email: adminEmail,
            password: await hashPassword("Admin@123"),
            role: "admin"
        });
    } else if (adminUser.role !== "admin") {
        adminUser.role = "admin";
        await adminUser.save();
    }

    const demoUserEmail = "user@studentmart.com";
    const demoUser = await User.findOne({ email: demoUserEmail });
    if (!demoUser) {
        await User.create({
            name: "Rahul P",
            email: demoUserEmail,
            password: await hashPassword("User@123"),
            role: "user"
        });
    }

    if ((await Product.countDocuments()) === 0) {
        await Product.insertMany(PRODUCTS.map((p) => ({ ...p, createdBy: adminUser._id })));
        console.log(`Seeded ${PRODUCTS.length} products`);
    }
}

module.exports = seedDatabase;
