import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { ORDER_STATUSES, formatDate, formatPrice } from '../utils.js'
import StatusBadge from '../Components/StatusBadge.jsx'
import ProductForm from '../Components/ProductForm.jsx'

export default function Admin() {
  const { toast } = useApp()
  const [data, setData] = useState(null)
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [tab, setTab] = useState('orders')
  const [formState, setFormState] = useState(null)
  const [statusFilter, setStatusFilter] = useState('All')

  const load = useCallback(async () => {
    try {
      const [o, p] = await Promise.all([api('/admin/overview'), api('/products?sort=name_asc')])
      setData(o)
      setProducts(p.products)
    } catch (err) {
      setError(err.message)
    }
  }, [])
  useEffect(() => { load() }, [load])

  async function setStatus(order, status) {
    try {
      const d = await api(`/admin/orders/${order._id}`, { method: 'PATCH', body: { status } })
      toast(d.message)
    } catch (err) {
      toast(err.message, 'error')
    }
    load()
  }

  async function removeProduct(p) {
    if (!window.confirm(`Delete "${p.name}"?`)) return
    try {
      const d = await api(`/products/${p._id}`, { method: 'DELETE' })
      toast(d.message)
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  if (error) return <div className="page"><p className="form-error">{error}</p></div>
  if (!data) return <div className="page"><p className="muted center-text">Loading dashboard…</p></div>

  const s = data.stats
  const cards = [
    ['Revenue', formatPrice(s.totalRevenue)], ['Total orders', s.totalOrders], ['In progress', s.pendingOrders],
    ['Delivered', s.deliveredOrders], ['Units sold', s.totalUnitsSold], ['Customers', s.totalUsers],
    ['Products', s.totalProducts], ['Low stock', s.lowStock],
  ]
  const orders = statusFilter === 'All' ? data.orders : data.orders.filter((o) => o.status === statusFilter)

  return (
    <div className="page">
      <div className="page-head"><div><h1>Admin Dashboard</h1><p className="muted">Manage orders, products and customers.</p></div></div>

      <div className="stat-grid">
        {cards.map(([label, value]) => (
          <div key={label} className="stat-card"><span className="muted small">{label}</span><strong>{value}</strong></div>
        ))}
      </div>

      <section className="panel">
        <div className="tabs">
          {[['orders', `Orders (${data.orders.length})`], ['products', `Products (${products.length})`], ['users', `Users (${data.users.length})`]].map(([k, l]) => (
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
                        <select
                          value={o.status}
                          disabled={['Cancelled', 'Delivered'].includes(o.status)}
                          onChange={(e) => setStatus(o, e.target.value)}
                          aria-label={`Update status of ${o.orderNumber}`}
                        >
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
            <div className="table-tools"><button type="button" className="btn btn-primary btn-sm" onClick={() => setFormState({})}>+ Add Product</button></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td className="emoji-cell">{p.icon}</td>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.category}</td>
                      <td>{formatPrice(p.price)}</td>
                      <td><span className={`stock ${p.stock === 0 ? 'out' : p.stock <= 5 ? 'low' : 'ok'}`}>{p.stock}</span></td>
                      <td>
                        <button type="button" className="link-btn" onClick={() => setFormState(p)}>Edit</button>{' '}
                        <button type="button" className="link-btn danger" onClick={() => removeProduct(p)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'users' && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Mobile</th><th>USN</th><th>Joined</th></tr></thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u._id}>
                    <td><strong>{u.name}</strong></td><td>{u.email}</td>
                    <td><span className={`status-badge ${u.role === 'admin' ? 'status-shipped' : 'status-placed'}`}>{u.role}</span></td>
                    <td>{u.mobile || '—'}</td><td>{u.usn || '—'}</td><td>{formatDate(u.createdAt, false)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
