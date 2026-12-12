import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import useDebounce from '../hooks/useDebounce.js'
import useInterval from '../hooks/useInterval.js'
import ProductCard from '../components/ProductCard.jsx'
import Countdown from '../components/Countdown.jsx'
import ProductImage from '../components/ProductImage.jsx'
import { formatPrice, firstImage } from '../utils.js'

const TYPES = [
  ['all', 'Everything'],
  ['auction', '🔨 Live auctions'],
  ['fixed', '🏷️ Buy now'],
]

export default function Home() {
  const { setCart, toast, user } = useApp()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('newest')
  const [showEnded, setShowEnded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const q = useDebounce(search.trim(), 300)

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ sort, type, status: showEnded ? 'all' : 'live' })
      if (q) params.set('q', q)
      if (category !== 'All') params.set('category', category)
      const [p, c] = await Promise.all([api(`/products?${params}`), api('/products/categories')])
      setProducts(p.products)
      setCategories(c.categories)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [q, category, type, sort, showEnded])

  useEffect(() => {
    load()
  }, [load])
  useInterval(load, 15000) // keep bids/prices fresh

  const addToCart = useCallback(
    async (p) => {
      setBusyId(p._id)
      try {
        const d = await api('/cart/items', { method: 'POST', body: { productId: p._id, quantity: 1 } })
        setCart(d.cart)
        toast(d.message)
      } catch (err) {
        toast(err.message, 'error')
      } finally {
        setBusyId(null)
      }
    },
    [setCart, toast],
  )

  // Hero: the three auctions ending soonest (computed from loaded data)
  const spotlight = useMemo(
    () =>
      products
        .filter((p) => p.listingType === 'auction' && !p.ended)
        .sort((a, b) => new Date(a.auction.endsAt) - new Date(b.auction.endsAt))
        .slice(0, 3),
    [products],
  )
  const liveCount = products.filter((p) => p.listingType === 'auction' && !p.ended).length
  const totalBids = products.reduce((s, p) => s + (p.auction?.bidCount || 0), 0)

  const reset = () => {
    setSearch('')
    setCategory('All')
    setType('all')
    setSort('newest')
  }

  return (
    <>
      <section className="market-head">
        <div className="mh-glow" />
        <div className="mh-inner">
          <div>
            <span className="eyebrow"><i className="live-dot" /> Marketplace</span>
            <h1>Hello, {user.name.split(' ')[0]} <span className="wave">👋</span></h1>
            <p>Find your next win — {liveCount} auction{liveCount !== 1 && 's'} live and {totalBids} bids placed.</p>
          </div>
          <div className="mh-spot">
            {spotlight.map((p) => (
              <button key={p._id} type="button" className="mh-chip" onClick={() => navigate(`/product/${p._id}`)}>
                <span className="mh-thumb"><ProductImage src={firstImage(p)} emoji={p.emoji} alt="" /></span>
                <span className="mh-info"><b>{p.name}</b><em>{formatPrice(p.currentPrice)}</em></span>
                <Countdown endsAt={p.auction.endsAt} />
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              ⚡ LIVE AUCTIONS &nbsp;•&nbsp; 🔨 BID TO WIN &nbsp;•&nbsp; 🚚 FREE DELIVERY OVER ₹999 &nbsp;•&nbsp; 🏆 WIN &amp; PAY IN 48 HOURS &nbsp;•&nbsp; ⏱ LAST-MINUTE BIDS EXTEND THE CLOCK &nbsp;•&nbsp;&nbsp;
            </span>
          ))}
        </div>
      </div>

      <div className="page" id="browse">
        <div className="toolbar">
          <div className="search-box">
            <span>🔍</span>
            <input type="search" placeholder="Search products by name…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
            <option value="All">All categories</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
            <option value="ending_soon">Ending soonest</option>
            <option value="most_bids">Most bids</option>
          </select>
        </div>

        <div className="filter-row">
          <div className="segmented">
            {TYPES.map(([k, l]) => (
              <button key={k} type="button" className={type === k ? 'active' : ''} onClick={() => setType(k)}>{l}</button>
            ))}
          </div>
          <div className="chips">
            {['All', ...categories].map((c) => (
              <button key={c} type="button" className={`chip ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>
          <label className="check">
            <input type="checkbox" checked={showEnded} onChange={(e) => setShowEnded(e.target.checked)} /> Show ended
          </label>
        </div>

        {error && <p className="form-error">{error}</p>}
        {loading ? (
          <div className="grid">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="card skeleton" />)}
          </div>
        ) : products.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🔍</div>
            <h3>No listings match</h3>
            <p className="muted">Try a different search or clear your filters.</p>
            <button type="button" className="btn btn-ghost" onClick={reset}>Clear filters</button>
          </div>
        ) : (
          <>
            <p className="muted result-count">{products.length} listing{products.length !== 1 && 's'}</p>
            <div className="grid">
              {products.map((p) => (
                <ProductCard key={p._id} product={p} onAddToCart={addToCart} busy={busyId === p._id} />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}
