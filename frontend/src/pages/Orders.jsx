import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { ORDER_STATUSES, formatDate, formatPrice } from '../utils.js'
import StatusBadge from '../components/StatusBadge.jsx'

export default function Orders() {
  const { toast } = useApp()
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All')

  const load = useCallback(() => {
    api('/orders/my').then((d) => setOrders(d.orders)).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  async function cancel(order) {
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return
    try {
      const d = await api(`/orders/${order._id}/cancel`, { method: 'PATCH' })
      toast(d.message)
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  if (error) return <div className="page"><p className="form-error">{error}</p></div>
  if (!orders) return <div className="page"><p className="muted center-text">Loading orders…</p></div>

  const shown = filter === 'All' ? orders : orders.filter((o) => o.status === filter)

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>My Orders</h1><p className="muted">{orders.length} order{orders.length !== 1 && 's'} in total</p></div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter orders by status">
          <option value="All">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📦</div>
          <h3>{orders.length ? 'No orders with this status' : "You haven't placed any orders yet"}</h3>
          <Link to="/explore" className="btn btn-primary">Start shopping</Link>
        </div>
      ) : (
        <div className="stack">
          {shown.map((o) => (
            <article key={o._id} className="panel order-card">
              <div className="order-head">
                <div>
                  <strong>{o.orderNumber}</strong>
                  <div className="muted small">{formatDate(o.createdAt)}</div>
                </div>
                <StatusBadge status={o.status} />
                <div className="order-total">{formatPrice(o.totalAmount)}</div>
              </div>
              <div className="order-items">
                {o.items.map((i, idx) => (
                  <span key={idx} className="item-pill">{i.emoji} {i.name} × {i.quantity}</span>
                ))}
              </div>
              <div className="order-actions">
                <Link to={`/orders/${o._id}`} className="btn btn-primary btn-sm">Track / Details</Link>
                {['Placed', 'Confirmed'].includes(o.status) && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => cancel(o)}>Cancel order</button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
