import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { formatPrice, formatDate } from '../utils.js'
import ProductMedia from '../Components/ProductMedia.jsx'

export default function ProductDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { setCart, toast } = useApp()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setProduct(null)
    setError('')
    setQty(1)
    api(`/products/${id}`)
      .then((d) => setProduct(d.product))
      .catch((e) => setError(e.message))
  }, [id])

  async function add(goToCart) {
    setBusy(true)
    try {
      const data = await api('/cart/items', { method: 'POST', body: { productId: id, quantity: qty } })
      setCart(data.cart)
      toast(data.message)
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
        <div className="empty">
          <div className="empty-icon">😕</div>
          <h3>{error}</h3>
          <Link to="/" className="btn btn-primary">Back to shop</Link>
        </div>
      </div>
    )
  if (!product) return <div className="page"><p className="muted center-text">Loading…</p></div>

  const max = Math.min(20, product.stock)

  return (
    <div className="page">
      <Link to="/" className="back-link">← Back to products</Link>
      <div className="detail">
        <ProductMedia product={product} size="large" />
        <div className="detail-info">
          <span className="tag">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="detail-price">{formatPrice(product.price)}</div>
          {product.stock === 0 ? (
            <span className="stock out">Out of stock</span>
          ) : product.stock <= 5 ? (
            <span className="stock low">Hurry! Only {product.stock} left</span>
          ) : (
            <span className="stock ok">In stock ({product.stock} available)</span>
          )}
          <p className="detail-desc">{product.description || 'No description provided.'}</p>

          {product.stock > 0 && (
            <div className="qty-row">
              <span>Quantity</span>
              <div className="qty-control">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>−</button>
                <span>{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max}>+</button>
              </div>
            </div>
          )}
          <div className="detail-actions">
            <button type="button" className="btn btn-primary" disabled={product.stock === 0 || busy} onClick={() => add(false)}>
              Add to Cart
            </button>
            <button type="button" className="btn btn-dark" disabled={product.stock === 0 || busy} onClick={() => add(true)}>
              Buy Now
            </button>
          </div>
          <p className="muted small">Listed on {formatDate(product.createdAt, false)} · Free delivery on orders above ₹999</p>
        </div>
      </div>
    </div>
  )
}
