import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { formatDate, formatPrice } from '../utils.js'
import { AddressText } from '../components/AddressForm.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

export default function OrderSuccess() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api(`/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message))
  }, [id])

  if (error) return <div className="page"><p className="form-error">{error}</p></div>
  if (!order) return <div className="page"><p className="muted center-text">Loading…</p></div>

  return (
    <div className="page">
      <div className="panel confirm">
        <div className="confirm-check">✓</div>
        <h1>Order Confirmed!</h1>
        <p className="muted">Thank you, {order.customer.name}. A confirmation has been saved to your account.</p>

        <div className="confirm-meta">
          <div><span className="muted small">Order number</span><strong>{order.orderNumber}</strong></div>
          <div><span className="muted small">Placed on</span><strong>{formatDate(order.createdAt)}</strong></div>
          <div><span className="muted small">Payment</span><strong>{order.paymentMethod}</strong></div>
          <div><span className="muted small">Status</span><StatusBadge status={order.status} /></div>
        </div>

        <div className="confirm-grid">
          <div>
            <h3>Items</h3>
            <ul className="mini-items">
              {order.items.map((i, idx) => (
                <li key={idx}><span>{i.emoji} {i.name} × {i.quantity}</span><span>{formatPrice(i.lineTotal)}</span></li>
              ))}
            </ul>
            <div className="summary-lines">
              <div><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
              <div><span>Delivery</span><span>{order.shippingFee ? formatPrice(order.shippingFee) : 'FREE'}</span></div>
              <div className="total"><span>Total</span><span>{formatPrice(order.totalAmount)}</span></div>
            </div>
          </div>
          <div>
            <h3>Delivering to</h3>
            <p><AddressText a={order.shippingAddress} /></p>
          </div>
        </div>

        <div className="confirm-actions">
          <Link to={`/orders/${order._id}`} className="btn btn-primary">Track order</Link>
          <Link to="/orders" className="btn btn-ghost">View all orders</Link>
          <Link to="/explore" className="btn btn-ghost">Continue shopping</Link>
        </div>
      </div>
    </div>
  )
}
