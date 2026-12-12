import { memo } from 'react'
import { useNavigate } from 'react-router-dom'
import ProductImage from './ProductImage.jsx'
import Countdown from './Countdown.jsx'
import { formatPrice, firstImage } from '../utils.js'

function ProductCard({ product: p, onAddToCart, busy }) {
  const navigate = useNavigate()
  const isAuction = p.listingType === 'auction'
  const open = `/product/${p._id}`

  return (
    <article className={`card ${p.ended ? 'card-ended' : ''}`} onClick={() => navigate(open)}>
      <div className="card-media">
        <ProductImage src={firstImage(p)} emoji={p.emoji} alt={p.name} />
        <span className={`pill ${isAuction ? 'pill-auction' : 'pill-buy'}`}>{isAuction ? '🔨 Auction' : 'Buy Now'}</span>
        {isAuction && !p.ended && (
          <span className="card-timer"><Countdown endsAt={p.auction.endsAt} /></span>
        )}
        {p.ended && <span className="card-ended-tag">{isAuction ? 'Auction ended' : 'Sold out'}</span>}
      </div>
      <div className="card-body">
        <span className="tag">{p.category}</span>
        <h3>{p.name}</h3>
        <div className="card-price">
          <div>
            <small>{isAuction ? (p.auction.bidCount ? 'Current bid' : 'Starting bid') : 'Price'}</small>
            <strong>{formatPrice(p.currentPrice)}</strong>
          </div>
          {isAuction ? (
            <span className="bids-count">{p.auction.bidCount} bid{p.auction.bidCount !== 1 && 's'}</span>
          ) : p.stock <= 5 && p.stock > 0 ? (
            <span className="stock low">Only {p.stock} left</span>
          ) : null}
        </div>
        {isAuction ? (
          <button type="button" className="btn btn-accent btn-block" onClick={() => navigate(open)}>
            {p.ended ? 'View result' : 'Place a bid'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={p.ended || busy}
            onClick={(e) => {
              e.stopPropagation()
              onAddToCart(p)
            }}
          >
            {p.ended ? 'Sold out' : busy ? 'Adding…' : 'Add to cart'}
          </button>
        )}
      </div>
    </article>
  )
}

export default memo(ProductCard)
