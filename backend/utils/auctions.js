const Product = require("../Models/Product");
const Cart = require("../Models/Cart");

const PAYMENT_WINDOW_MS = 48 * 60 * 60 * 1000;

/**
 * Closes one auction if its time is up. The conditional update makes this
 * atomic, so even if the sweeper and a page request race, only one wins.
 * The winner receives the item in their cart, locked at the winning bid.
 */
async function closeAuctionIfDue(productId) {
    const product = await Product.findOneAndUpdate(
        {
            _id: productId,
            listingType: "auction",
            "auction.closed": false,
            "auction.endsAt": { $lte: new Date() }
        },
        { $set: { "auction.closed": true } },
        { new: true }
    );
    if (!product) return null;

    if (product.auction.bidCount > 0 && product.auction.highestBidder) {
        const userId = product.auction.highestBidder;
        await Cart.updateOne({ userId }, { $pull: { items: { productId: product._id } } });
        await Cart.updateOne(
            { userId },
            {
                $push: {
                    items: {
                        productId: product._id,
                        quantity: 1,
                        source: "auction",
                        lockedPrice: product.auction.currentBid,
                        expiresAt: new Date(Date.now() + PAYMENT_WINDOW_MS)
                    }
                }
            },
            { upsert: true }
        );
    }
    return product;
}

async function closeDueAuctions() {
    const due = await Product.find(
        { listingType: "auction", "auction.closed": false, "auction.endsAt": { $lte: new Date() } },
        { _id: 1 }
    ).lean();
    for (const d of due) await closeAuctionIfDue(d._id);
    return due.length;
}

function startAuctionSweeper(intervalMs = 10000) {
    const run = () => closeDueAuctions().catch((e) => console.error("Auction sweeper:", e.message));
    run();
    return setInterval(run, intervalMs);
}

module.exports = { closeAuctionIfDue, closeDueAuctions, startAuctionSweeper, PAYMENT_WINDOW_MS };
