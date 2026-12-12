import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { formatPrice } from '../utils.js'
import ProductMedia from '../Components/ProductMedia.jsx'
import ProductForm from '../Components/ProductForm.jsx'

export default function Shop() {
  const { user, setCart, toast } = useApp()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('newest')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formState, setFormState] = useState(null) // null | {} (new) | product (edit)
  const [busyId, setBusyId] = useState(null)

  // Debounce the search box
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(async () => {
    setError('')
    try {
      const params = new URLSearchParams({ sort })
      if (query) params.set('q', query)
      if (category !== 'All') params.set('category', category)
      const [p, c] = await Promise.all([api(`/products?${params}`), api('/products/categories')])
      setProducts(p.products)
      setCategories(c.categories)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [query, category, sort])

  useEffect(() => {
    load()
  }, [load])

  async function addToCart(product, e) {
    e.stopPropagation()
    setBusyId(product._id)
    try {
      const data = await api('/cart/items', { method: 'POST', body: { productId: product._id, quantity: 1 } })
      setCart(data.cart)
      toast(data.message)
    } catch (err) {
      toast(err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(product, e) {
    e.stopPropagation()
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    try {
      const data = await api(`/products/${product._id}`, { method: 'DELETE' })
      toast(data.message)
      load()
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const canManage = (p) => user.role === 'admin' || (p.createdBy && String(p.createdBy) === String(user.id))
  const clearFilters = () => {
    setSearch('')
    setCategory('All')
    setSort('newest')
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Shop</h1>
          <p className="muted">Everything a student needs, delivered to your campus.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setFormState({})}>
          + Add Product
        </button>
      </div>

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search products by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="All">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A–Z</option>
        </select>
      </div>

      <div className="chips">
        {['All', ...categories].map((c) => (
          <button key={c} type="button" className={`chip ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading ? (
        <p className="muted center-text">Loading products…</p>
      ) : products.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🔍</div>
          <h3>No products found</h3>
          <p className="muted">Try a different search or category.</p>
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <>
          <p className="muted result-count">{products.length} product{products.length !== 1 && 's'}</p>
          <div className="product-grid">
            {products.map((p) => (
              <article key={p._id} className="product-card" onClick={() => navigate(`/product/${p._id}`)}>
                <ProductMedia product={p} />
                <div className="product-body">
                  <span className="tag">{p.category}</span>
                  <h3>{p.name}</h3>
                  <div className="product-row">
                    <strong className="price">{formatPrice(p.price)}</strong>
                    {p.stock === 0 ? (
                      <span className="stock out">Out of stock</span>
                    ) : p.stock <= 5 ? (
                      <span className="stock low">Only {p.stock} left</span>
                    ) : (
                      <span className="stock ok">In stock</span>
                    )}
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-block"
                      disabled={p.stock === 0 || busyId === p._id}
                      onClick={(e) => addToCart(p, e)}
                    >
                      {p.stock === 0 ? 'Unavailable' : busyId === p._id ? 'Adding…' : 'Add to Cart'}
                    </button>
                  </div>
                  {canManage(p) && (
                    <div className="card-manage">
                      <button type="button" className="link-btn" onClick={(e) => { e.stopPropagation(); setFormState(p) }}>Edit</button>
                      <button type="button" className="link-btn danger" onClick={(e) => remove(p, e)}>Delete</button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {formState && (
        <ProductForm
          product={formState._id ? formState : null}
          categories={categories}
          onClose={() => setFormState(null)}
          onSaved={(msg) => {
            setFormState(null)
            toast(msg)
            load()
          }}
        />
      )}
    </div>
  )
}
