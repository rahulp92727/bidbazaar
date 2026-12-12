import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import useInterval from '../hooks/useInterval.js'
import Gallery from '../components/Gallery.jsx'
import BidPanel from '../components/BidPanel.jsx'
import { formatPrice, formatDate, timeAgo } from '../utils.js'

export default function ProductDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, setCart, refreshCart, toast } = useApp()
  const [product, setProduct] = useState(null)
  const [bids, setBids] = useState([])
  const [error, setError] = useState('')
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)
  const wasLeading = useRef(false)

  const load = useCallback(async () => {
    try {
      const d = await api(`/products/${id}`)
      const p = d.product
      if (p.listingType === 'auction') {
        const b = await api(`/products/${id}/bids`)
        setBids(b.bids)
        const leading = !!p.auction.highestBidder && String(p.auction.highestBidder) === String(user.id)
        p._outbid = wasLeading.current && !leading && !p.ended
        if (!p.ended) wasLeading.current = leading
        // auction just ended and I won → cart now has it
        if (p.ended && leading) refreshCart()
      }
      setProduct(p)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [id, user.id, refreshCart])

  useEffect(() => {
    setProduct(null)
    setQty(1)
    wasLeading.current = false
    load()
  }, [load])

  // Poll while an auction is live so bids appear without refreshing
  useInterval(load, product?.listingType === 'auction' && !product?.ended ? 4000 : null)

  async function addToCart(goToCart) {
    setBusy(true)
    try {
      const d = await api('/cart/items', { method: 'POST', body: { productId: id, quantity: qty } })
      setCart(d.cart)
      toast(d.message)
      if (goToCart) navigate('/cart')
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  if (error)
    return (
      <div className="page">
        <div className="empty"><div className="empty-icon">😕</div><h3>{error}</h3><Link to="/explore" className="btn btn-primary">Back to explore</Link></div>
      </div>
    )
  if (!product) return <div className="page"><p className="muted center-text">Loading…</p></div>

  const isAuction = product.listingType === 'auction'
  const isSeller = String(product.seller) === String(user.id)
  const max = Math.min(20, product.stock)

  return (
    <div className="page">
      <Link to="/explore" className="back-link">← Back to explore</Link>
      <div className="detail">
        <Gallery images={product.images} emoji={product.emoji} name={product.name} />

        <div className="detail-info">
          <div className="detail-tags">
            <span className="tag">{product.category}</span>
            <span className={`pill ${isAuction ? 'pill-auction' : 'pill-buy'} static`}>{isAuction ? '🔨 Auction' : 'Buy now'}</span>
          </div>
          <h1>{product.name}</h1>
          <p className="muted small">Sold by <strong>{product.sellerName || 'a student seller'}</strong> · listed {formatDate(product.createdAt, false)}</p>

          {isAuction ? (
            <BidPanel product={product} onBidPlaced={(p) => (p ? setProduct({ ...p, _outbid: false }) : load())} />
          ) : (
            <div className="buy-panel">
              <div className="bid-amount">{formatPrice(product.price)}</div>
              {product.stock === 0 ? (
                <span className="stock out">Out of stock</span>
              ) : product.stock <= 5 ? (
                <span className="stock low">Hurry! Only {product.stock} left</span>
              ) : (
                <span className="stock ok">In stock ({product.stock} available)</span>
              )}
              {product.stock > 0 && !isSeller && (
                <>
                  <div className="qty-row">
                    <span>Quantity</span>
                    <div className="qty-control">
                      <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>−</button>
                      <span>{qty}</span>
                      <button type="button" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max}>+</button>
                    </div>
                  </div>
                  <div className="detail-actions">
                    <button type="button" className="btn btn-primary" disabled={busy} onClick={() => addToCart(false)}>Add to cart</button>
                    <button type="button" className="btn btn-accent" disabled={busy} onClick={() => addToCart(true)}>Buy now</button>
                  </div>
                </>
              )}
              {isSeller && <p className="hint">This is your listing.</p>}
            </div>
          )}

          <div className="desc">
            <h3>About this item</h3>
            <p>{product.description || 'No description provided.'}</p>
          </div>
        </div>
      </div>

      {isAuction && (
        <section className="panel bid-history">
          <h2>Bid history</h2>
          {bids.length === 0 ? (
            <p className="muted">No bids yet — be the first!</p>
          ) : (
            <ul>
              {bids.map((b, i) => (
                <li key={b._id} className={i === 0 ? 'top' : ''}>
                  <span className="who">{i === 0 && '👑 '}{b.mine ? 'You' : b.userName}</span>
                  <span className="muted small">{timeAgo(b.createdAt)}</span>
                  <strong>{formatPrice(b.amount)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
