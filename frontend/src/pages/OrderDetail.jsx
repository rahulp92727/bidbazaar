import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { ORDER_STEPS, formatDate, formatPrice } from '../utils.js'
import { AddressText } from '../components/AddressForm.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

export default function OrderDetail() {
  const { id } = useParams()
  const { toast } = useApp()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api(`/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message))
  }, [id])
  useEffect(load, [load])

  async function cancel() {
    if (!window.confirm('Cancel this order?')) return
    try {
      const d = await api(`/orders/${id}/cancel`, { method: 'PATCH' })
      toast(d.message)
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  if (error)
    return (
      <div className="page">
        <div className="empty"><h3>{error}</h3><Link to="/orders" className="btn btn-primary">Back to orders</Link></div>
      </div>
    )
  if (!order) return <div className="page"><p className="muted center-text">Loading…</p></div>

  const cancelled = order.status === 'Cancelled'
  const currentIdx = ORDER_STEPS.indexOf(order.status)
  const timeOf = (s) => order.statusHistory.find((h) => h.status === s)?.at

  return (
    <div className="page">
      <Link to="/orders" className="back-link">← Back to orders</Link>
      <div className="page-head">
        <div>
          <h1>Order {order.orderNumber}</h1>
          <p className="muted">Placed on {formatDate(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <section className="panel">
        <h2>Order tracking</h2>
        {cancelled ? (
          <p className="form-error">This order was cancelled{timeOf('Cancelled') ? ` on ${formatDate(timeOf('Cancelled'))}` : ''}.</p>
        ) : (
          <ol className="tracker">
            {ORDER_STEPS.map((s, i) => (
              <li key={s} className={i < currentIdx ? 'done' : i === currentIdx ? 'current' : ''}>
                <span className="dot">{i <= currentIdx ? '✓' : i + 1}</span>
                <span className="step-name">{s}</span>
                <span className="step-time">{timeOf(s) ? formatDate(timeOf(s)) : ''}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="two-col">
        <section className="panel">
          <h2>Items</h2>
          {order.items.map((i, idx) => (
            <div key={idx} className="cart-row compact">
              <span className="item-emoji">{i.emoji}</span>
              <div className="cart-info">
                <strong>{i.name}</strong>
                <span className="muted small">{formatPrice(i.unitPrice)} × {i.quantity}</span>
              </div>
              <strong>{formatPrice(i.lineTotal)}</strong>
            </div>
          ))}
          <div className="summary-lines">
            <div><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
            <div><span>Delivery</span><span>{order.shippingFee ? formatPrice(order.shippingFee) : 'FREE'}</span></div>
            <div className="total"><span>Total</span><span>{formatPrice(order.totalAmount)}</span></div>
          </div>
        </section>
        <aside className="stack">
          <section className="panel">
            <h2>Delivery address</h2>
            <p><AddressText a={order.shippingAddress} /></p>
          </section>
          <section className="panel">
            <h2>Payment</h2>
            <p>{order.paymentMethod}</p>
          </section>
          {['Placed', 'Confirmed'].includes(order.status) && (
            <button type="button" className="btn btn-danger btn-block" onClick={cancel}>Cancel order</button>
          )}
        </aside>
      </div>
    </div>
  )
}
