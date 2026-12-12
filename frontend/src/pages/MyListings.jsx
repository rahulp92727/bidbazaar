import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import useFetch from '../hooks/useFetch.js'
import ProductForm from '../components/ProductForm.jsx'
import ProductImage from '../components/ProductImage.jsx'
import Countdown from '../components/Countdown.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatPrice, firstImage, formatDate } from '../utils.js'

export default function MyListings() {
  const { toast } = useApp()
  const { data, error, loading, reload } = useFetch('/products/mine')
  const [formState, setFormState] = useState(null) // null | {} | product
  const [tab, setTab] = useState('listings')
  const sales = useFetch('/orders/sales')

  async function remove(p) {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return
    try {
      const d = await api(`/products/${p._id}`, { method: 'DELETE' })
      toast(d.message)
      reload()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const products = data?.products || []

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>My listings</h1><p className="muted">Sell at a fixed price or let buyers bid it up.</p></div>
        <button type="button" className="btn btn-accent" onClick={() => setFormState({})}>+ New listing</button>
      </div>

      <div className="tabs standalone">
        <button type="button" className={`tab ${tab === 'listings' ? 'active' : ''}`} onClick={() => setTab('listings')}>Listings ({products.length})</button>
        <button type="button" className={`tab ${tab === 'sales' ? 'active' : ''}`} onClick={() => setTab('sales')}>Sales ({sales.data?.sales.length || 0})</button>
      </div>

      {tab === 'sales' && (
        <section className="panel">
          <div className="earn"><span className="muted small">Total earnings (excl. cancelled)</span><strong>{formatPrice(sales.data?.earnings || 0)}</strong></div>
          {!sales.data?.sales.length ? (
            <p className="muted center-text">No sales yet — when someone buys or wins your item it shows up here.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Order</th><th>Item</th><th>Buyer</th><th>City</th><th>Qty</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                <tbody>
                  {sales.data.sales.map((s, i) => (
                    <tr key={s.orderNumber + i}>
                      <td>{s.orderNumber}</td><td>{s.emoji} {s.item}{s.source === 'auction' && ' 🔨'}</td><td>{s.buyer}</td><td>{s.city}</td><td>{s.quantity}</td>
                      <td>{formatPrice(s.amount)}</td><td><StatusBadge status={s.status} /></td><td>{formatDate(s.placedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'listings' && error && <p className="form-error">{error}</p>}
      {tab === 'listings' && (loading ? (
        <p className="muted center-text">Loading…</p>
      ) : products.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🏷️</div>
          <h3>You haven't listed anything yet</h3>
          <button type="button" className="btn btn-accent" onClick={() => setFormState({})}>Create your first listing</button>
        </div>
      ) : (
        <div className="stack">
          {products.map((p) => {
            const auction = p.listingType === 'auction'
            return (
              <article key={p._id} className="panel bid-row">
                <div className="cart-thumb"><ProductImage src={firstImage(p)} emoji={p.emoji} alt={p.name} /></div>
                <div className="cart-info">
                  <Link to={`/product/${p._id}`} className="cart-name">{p.name}</Link>
                  <div className="row-gap">
                    <span className="tag">{p.category}</span>
                    <span className={`pill ${auction ? 'pill-auction' : 'pill-buy'} static`}>{auction ? 'Auction' : 'Fixed price'}</span>
                  </div>
                  {auction ? (
                    <span className="muted small">
                      {p.auction.bidCount} bid{p.auction.bidCount !== 1 && 's'} · {p.ended ? 'ended' : <>ends in <Countdown endsAt={p.auction.endsAt} /></>}
                    </span>
                  ) : (
                    <span className="muted small">{p.stock} in stock</span>
                  )}
                </div>
                <strong className="line-total">{formatPrice(p.currentPrice)}</strong>
                <div className="row-gap">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFormState(p)}>Edit</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(p)}>Delete</button>
                </div>
              </article>
            )
          })}
        </div>
      ))}

      {formState && (
        <ProductForm
          product={formState._id ? formState : null}
          onClose={() => setFormState(null)}
          onSaved={(m) => {
            setFormState(null)
            toast(m)
            reload()
          }}
        />
      )}
    </div>
  )
}
