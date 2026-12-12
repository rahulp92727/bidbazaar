const mongoose = require("mongoose");

const ORDER_STATUSES = [
    "Placed",
    "Confirmed",
    "Packed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
    "Cancelled"
];

const orderSchema = new mongoose.Schema(
    {
        orderNumber: { type: String, required: true, unique: true },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        customer: {
            name: { type: String, required: true },
            email: { type: String, required: true },
            mobile: { type: String, default: "" }
        },
        shippingAddress: {
            fullName: { type: String, required: true },
            phone: { type: String, required: true },
            line1: { type: String, required: true },
            line2: { type: String, default: "" },
            city: { type: String, required: true },
            state: { type: String, required: true },
            pincode: { type: String, required: true }
        },
        items: [
            {
                productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
                name: String,
                category: String,
                icon: String,
                imageUrl: String,
                unitPrice: Number,
                quantity: Number,
                lineTotal: Number
            }
        ],
        subtotal: { type: Number, required: true },
        shippingFee: { type: Number, required: true, default: 0 },
        totalAmount: { type: Number, required: true },
        paymentMethod: {
            type: String,
            enum: ["Cash on Delivery", "UPI", "Card"],
            default: "Cash on Delivery"
        },
        status: { type: String, enum: ORDER_STATUSES, default: "Placed" },
        statusHistory: [
            {
                status: String,
                at: { type: Date, default: Date.now }
            }
        ]
    },
    { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
