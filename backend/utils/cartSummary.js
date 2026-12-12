const Cart = require("../Models/Cart");
const { shippingFor } = require("./validators");

/**
 * Loads a user's cart with live product data and computes the totals.
 * Items whose product no longer exists are removed from the stored cart.
 */
async function buildCartView(userId) {
    const cart = await Cart.findOne({ userId }).populate("items.productId");
    if (!cart) {
        return { items: [], itemCount: 0, subtotal: 0, shippingFee: 0, total: 0 };
    }

    const alive = cart.items.filter((i) => i.productId);
    if (alive.length !== cart.items.length) {
        cart.items = alive;
        await cart.save();
    }

    const items = alive.map((i) => {
        const p = i.productId;
        return {
            productId: p._id,
            name: p.name,
            category: p.category,
            icon: p.icon,
            imageUrl: p.imageUrl,
            stock: p.stock,
            unitPrice: p.price,
            quantity: i.quantity,
            lineTotal: p.price * i.quantity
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
