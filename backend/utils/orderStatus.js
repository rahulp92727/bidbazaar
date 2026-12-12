const Product = require("../Models/Product");
const { ORDER_STATUSES } = require("../Models/Order");

/**
 * Moves an order to a new status, records history and returns stock when an
 * order is cancelled. Returns an error string or "" on success.
 */
async function applyStatus(order, status) {
    if (!ORDER_STATUSES.includes(status)) return "Invalid order status";
    if (order.status === status) return "";
    if (order.status === "Cancelled") return "A cancelled order cannot be changed";
    if (order.status === "Delivered" && status !== "Delivered") {
        return "A delivered order cannot be changed";
    }

    if (status === "Cancelled") {
        for (const item of order.items) {
            if (item.productId) {
                await Product.updateOne(
                    { _id: item.productId },
                    { $inc: { stock: item.quantity } }
                );
            }
        }
    }

    order.status = status;
    order.statusHistory.push({ status, at: new Date() });
    await order.save();
    return "";
}

module.exports = applyStatus;
