import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { ORDER_STATUSES, formatDate, formatPrice } from '../utils.js'
import StatusBadge from '../components/StatusBadge.jsx'
import ProductForm from '../components/ProductForm.jsx'
import ProductImage from '../components/ProductImage.jsx'
import Countdown from '../components/Countdown.jsx'
import DbExplorer from '../components/DbExplorer.jsx'
import { firstImage } from '../utils.js'

export default function Admin() {
  const { user: me, toast } = useApp()
  const [data, setData] = useState(null)
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [tab, setTab] = useState('orders')
  const [formState, setFormState] = useState(null)
  const [statusFilter, setStatusFilter] = useState('All')
  const [userSearch, setUserSearch] = useState('')

  const load = useCallback(async () => {
    try {
      const [o, p] = await Promise.all([api('/admin/overview'), api('/products?status=all&sort=newest')])
      setData(o)
      setProducts(p.products)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])

  async function call(fn, successFallback) {
    try {
      const d = await fn()
      toast(d.message || successFallback)
    } catch (err) {
      toast(err.message, 'error')
    }
    load()
  }

  const setStatus = (o, status) => call(() => api(`/admin/orders/${o._id}`, { method: 'PATCH', body: { status } }))
  const patchUser = (u, body) => call(() => api(`/admin/users/${u._id}`, { method: 'PATCH', body }))
  const deleteUser = (u) => window.confirm(`Delete ${u.name}? This cannot be undone.`) && call(() => api(`/admin/users/${u._id}`, { method: 'DELETE' }))
  const deleteProduct = (p) => window.confirm(`Delete "${p.name}"?`) && call(() => api(`/products/${p._id}`, { method: 'DELETE' }))

  if (error) return <div className="page"><p className="form-error">{error}</p></div>
  if (!data) return <div className="page"><p className="muted center-text">Loading dashboard…</p></div>

  const s = data.stats
  const cards = [
    ['Revenue', formatPrice(s.totalRevenue)], ['Orders', s.totalOrders], ['In progress', s.pendingOrders], ['Delivered', s.deliveredOrders],
    ['Users', s.totalUsers], ['Blocked', s.blockedUsers], ['Listings', s.totalProducts], ['Live auctions', s.liveAuctions],
  ]
  const orders = statusFilter === 'All' ? data.orders : data.orders.filter((o) => o.status === statusFilter)
  const users = data.users.filter((u) => !userSearch || `${u.name} ${u.email}`.toLowerCase().includes(userSearch.toLowerCase()))

  return (
    <div className="page">
      <div className="page-head"><div><h1>Admin panel</h1><p className="muted">Manage users, listings and orders.</p></div></div>

      <div className="stat-grid">
        {cards.map(([label, value]) => (
          <div key={label} className="stat-card"><span className="muted small">{label}</span><strong>{value}</strong></div>
        ))}
      </div>

      <section className="panel">
        <div className="tabs">
          {[['orders', `Orders (${data.orders.length})`], ['products', `Products (${products.length})`], ['users', `Users (${data.users.length})`], ['database', 'Database']].map(([k, l]) => (
            <button key={k} type="button" className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        {tab === 'orders' && (
          <>
            <div className="table-tools">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="All">All statuses</option>
                {ORDER_STATUSES.map((x) => <option key={x}>{x}</option>)}
              </select>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Placed</th><th>Status</th><th>Update</th></tr></thead>
                <tbody>
                  {orders.length === 0 && <tr><td colSpan={7} className="muted center-text">No orders</td></tr>}
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td><strong>{o.orderNumber}</strong></td>
                      <td>{o.customer.name}<div className="muted small">{o.customer.email}</div></td>
                      <td>{o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</td>
                      <td>{formatPrice(o.totalAmount)}</td>
                      <td>{formatDate(o.createdAt)}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td>
                        <select value={o.status} disabled={['Cancelled', 'Delivered'].includes(o.status)} onChange={(e) => setStatus(o, e.target.value)} aria-label={`Update status of ${o.orderNumber}`}>
                          {ORDER_STATUSES.map((x) => <option key={x}>{x}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'products' && (
          <>
            <div className="table-tools"><button type="button" className="btn btn-accent btn-sm" onClick={() => setFormState({})}>+ Add product</button></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th></th><th>Name</th><th>Seller</th><th>Type</th><th>Price / bid</th><th>Stock / ends</th><th>Actions</th></tr></thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td><div className="mini-thumb"><ProductImage src={firstImage(p)} emoji={p.emoji} alt="" /></div></td>
                      <td><strong>{p.name}</strong><div className="muted small">{p.category}</div></td>
                      <td>{p.sellerName}</td>
                      <td><span className={`pill ${p.listingType === 'auction' ? 'pill-auction' : 'pill-buy'} static`}>{p.listingType === 'auction' ? 'Auction' : 'Fixed'}</span></td>
                      <td>{formatPrice(p.currentPrice)}{p.listingType === 'auction' && <div className="muted small">{p.auction.bidCount} bids</div>}</td>
                      <td>{p.listingType === 'auction' ? (p.ended ? <span className="stock out">Ended</span> : <Countdown endsAt={p.auction.endsAt} />) : <span className={`stock ${p.stock === 0 ? 'out' : p.stock <= 5 ? 'low' : 'ok'}`}>{p.stock}</span>}</td>
                      <td>
                        <button type="button" className="link-btn" onClick={() => setFormState(p)}>Edit</button>{' '}
                        <button type="button" className="link-btn danger" onClick={() => deleteProduct(p)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'users' && (
          <>
            <div className="table-tools"><input type="search" placeholder="Search users…" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} /></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.map((u) => {
                    const self = u._id === me.id
                    return (
                      <tr key={u._id}>
                        <td><strong>{u.name}</strong>{self && <span className="muted small"> (you)</span>}</td>
                        <td>{u.email}</td>
                        <td>
                          <select value={u.role} disabled={self} onChange={(e) => patchUser(u, { role: e.target.value })}>
                            <option value="user">user</option><option value="admin">admin</option>
                          </select>
                        </td>
                        <td><span className={`status-badge ${u.isBlocked ? 'status-cancelled' : 'status-delivered'}`}>{u.isBlocked ? 'Blocked' : 'Active'}</span></td>
                        <td>{formatDate(u.createdAt, false)}</td>
                        <td>
                          {!self && (
                            <>
                              <button type="button" className="link-btn" onClick={() => patchUser(u, { isBlocked: !u.isBlocked })}>{u.isBlocked ? 'Unblock' : 'Block'}</button>{' '}
                              <button type="button" className="link-btn danger" onClick={() => deleteUser(u)}>Delete</button>
                            </>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        {tab === 'database' && <DbExplorer />}
      </section>

      {formState && (
        <ProductForm
          product={formState._id ? formState : null}
          categories={[...new Set(products.map((p) => p.category))]}
          onClose={() => setFormState(null)}
          onSaved={(m) => { setFormState(null); toast(m); load() }}
        />
      )}
    </div>
  )
}
