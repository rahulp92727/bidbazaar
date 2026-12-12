const Cart = require("../Models/Cart");
const { shippingFor } = require("./validators");

/** Loads a user's cart with live product data and totals. Drops dead/expired lines. */
async function buildCartView(userId) {
    const cart = await Cart.findOne({ userId }).populate("items.productId");
    if (!cart) return { items: [], itemCount: 0, subtotal: 0, shippingFee: 0, total: 0 };

    const now = Date.now();
    const alive = cart.items.filter(
        (i) => i.productId && !(i.expiresAt && new Date(i.expiresAt).getTime() < now)
    );
    if (alive.length !== cart.items.length) {
        await Cart.updateOne(
            { _id: cart._id },
            { $set: { items: alive.map((i) => ({
                productId: i.productId._id,
                quantity: i.quantity,
                source: i.source,
                lockedPrice: i.lockedPrice,
                expiresAt: i.expiresAt
            })) } }
        );
    }

    const items = alive.map((i) => {
        const p = i.productId;
        const unitPrice = i.lockedPrice != null ? i.lockedPrice : p.currentPrice;
        return {
            productId: p._id,
            sellerId: p.seller,
            name: p.name,
            category: p.category,
            emoji: p.emoji,
            image: p.images && p.images[0] ? p.images[0] : "",
            stock: p.stock,
            source: i.source,
            locked: i.source === "auction",
            expiresAt: i.expiresAt,
            unitPrice,
            quantity: i.quantity,
            lineTotal: unitPrice * i.quantity
        };
    });

    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const shippingFee = shippingFor(subtotal);
    return {
        items,
        itemCount: items.reduce((s, i) => s + i.quantity, 0),
        subtotal,
        shippingFee,
        total: subtotal + shippingFee
    };
}

module.exports = buildCartView;
