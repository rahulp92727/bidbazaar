import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { formatPrice } from '../utils.js'
import ProductMedia from '../Components/ProductMedia.jsx'

export const FREE_SHIPPING_AT = 999

export function OrderSummary({ cart }) {
  return (
    <div className="summary-lines">
      <div><span>Subtotal ({cart.itemCount} item{cart.itemCount !== 1 && 's'})</span><span>{formatPrice(cart.subtotal)}</span></div>
      <div><span>Delivery</span><span>{cart.shippingFee === 0 ? 'FREE' : formatPrice(cart.shippingFee)}</span></div>
      <div className="total"><span>Total</span><span>{formatPrice(cart.total)}</span></div>
    </div>
  )
}

export default function Cart() {
  const { cart, setCart, toast } = useApp()
  const navigate = useNavigate()
  const [busyId, setBusyId] = useState(null)

  async function run(id, fn) {
    setBusyId(id)
    try {
      const data = await fn()
      setCart(data.cart)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const setQty = (item, quantity) =>
    run(item.productId, () => api(`/cart/items/${item.productId}`, { method: 'PUT', body: { quantity } }))
  const removeItem = (item) =>
    run(item.productId, async () => {
      const d = await api(`/cart/items/${item.productId}`, { method: 'DELETE' })
      toast(`${item.name} removed`)
      return d
    })
  const clearCart = () => {
    if (!window.confirm('Remove all items from your cart?')) return
    run('all', () => api('/cart', { method: 'DELETE' }))
  }

  if (cart.items.length === 0)
    return (
      <div className="page">
        <div className="empty">
          <div className="empty-icon">🛒</div>
          <h3>Your cart is empty</h3>
          <p className="muted">Add some products to get started.</p>
          <Link to="/" className="btn btn-primary">Continue shopping</Link>
        </div>
      </div>
    )

  const hasProblem = cart.items.some((i) => i.stock < i.quantity)
  const remaining = FREE_SHIPPING_AT - cart.subtotal

  return (
    <div className="page">
      <div className="page-head">
        <h1>Shopping Cart</h1>
        <button type="button" className="btn btn-ghost" onClick={clearCart}>Clear cart</button>
      </div>
      <div className="two-col">
        <div className="panel">
          {cart.items.map((item) => (
            <div key={item.productId} className="cart-row">
              <ProductMedia product={item} size="thumb" />
              <div className="cart-info">
                <Link to={`/product/${item.productId}`} className="cart-name">{item.name}</Link>
                <span className="tag">{item.category}</span>
                <span className="muted small">{formatPrice(item.unitPrice)} each</span>
                {item.stock < item.quantity && (
                  <span className="form-error small">Only {item.stock} in stock – please reduce the quantity</span>
                )}
              </div>
              <div className="qty-control">
                <button type="button" disabled={busyId === item.productId || item.quantity <= 1} onClick={() => setQty(item, item.quantity - 1)}>−</button>
                <span>{item.quantity}</span>
                <button type="button" disabled={busyId === item.productId || item.quantity >= Math.min(20, item.stock)} onClick={() => setQty(item, item.quantity + 1)}>+</button>
              </div>
              <strong className="line-total">{formatPrice(item.lineTotal)}</strong>
              <button type="button" className="icon-btn" aria-label={`Remove ${item.name}`} disabled={busyId === item.productId} onClick={() => removeItem(item)}>✕</button>
            </div>
          ))}
        </div>

        <aside className="panel summary">
          <h2>Order Summary</h2>
          <OrderSummary cart={cart} />
          {remaining > 0 ? (
            <p className="hint">Add {formatPrice(remaining)} more for free delivery</p>
          ) : (
            <p className="hint ok">🎉 You've unlocked free delivery</p>
          )}
          <button type="button" className="btn btn-primary btn-block" disabled={hasProblem} onClick={() => navigate('/checkout')}>
            Proceed to Checkout
          </button>
          <Link to="/" className="btn btn-ghost btn-block">Continue shopping</Link>
        </aside>
      </div>
    </div>
  )
}
