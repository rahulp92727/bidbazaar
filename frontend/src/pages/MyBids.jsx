import { useState } from 'react'
import { Link } from 'react-router-dom'
import useFetch from '../hooks/useFetch.js'
import useInterval from '../hooks/useInterval.js'
import ProductImage from '../components/ProductImage.jsx'
import Countdown from '../components/Countdown.jsx'
import { formatPrice, firstImage } from '../utils.js'

const FILTERS = ['All', 'Winning', 'Outbid', 'Won', 'Lost']


export default function MyBids() {
  const { data, error, loading, reload } = useFetch('/bids/my')
  const [filter, setFilter] = useState('All')
  useInterval(reload, 8000)

  if (loading) return <div className="page"><p className="muted center-text">Loading your bids…</p></div>
  if (error) return <div className="page"><p className="form-error">{error}</p></div>

  const bids = data.bids.filter((b) => filter === 'All' || b.status === filter)
  const count = (s) => data.bids.filter((b) => b.status === s).length

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>My bids</h1><p className="muted">Track every auction you've joined.</p></div>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><span className="muted small">Winning now</span><strong className="ok-text">{count('Winning')}</strong></div>
        <div className="stat-card"><span className="muted small">Outbid</span><strong className="warn-text">{count('Outbid')}</strong></div>
        <div className="stat-card"><span className="muted small">Auctions won</span><strong>{count('Won')}</strong></div>
        <div className="stat-card"><span className="muted small">Lost</span><strong>{count('Lost')}</strong></div>
      </div>

      <div className="chips">
        {FILTERS.map((f) => (
          <button key={f} type="button" className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      {bids.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🔨</div>
          <h3>{data.bids.length ? 'Nothing in this view' : "You haven't placed any bids yet"}</h3>
          <Link to="/explore" className="btn btn-accent">Browse auctions</Link>
        </div>
      ) : (
        <div className="stack">
          {bids.map(({ product: p, myBid, currentBid, status }) => (
            <article key={p._id} className="panel bid-row">
              <div className="cart-thumb"><ProductImage src={firstImage(p)} emoji={p.emoji} alt={p.name} /></div>
              <div className="cart-info">
                <Link to={`/product/${p._id}`} className="cart-name">{p.name}</Link>
                <span className="muted small">Your highest bid {formatPrice(myBid)} · current {formatPrice(currentBid)}</span>
                {!p.auction.closed && <span className="small">Ends in <Countdown endsAt={p.auction.endsAt} /></span>}
              </div>
              <span className={`status-badge bid-${status.toLowerCase()}`}>{status}</span>
              <Link to={status === 'Won' ? '/cart' : `/product/${p._id}`} className={`btn btn-sm ${status === 'Outbid' ? 'btn-accent' : 'btn-ghost'}`}>
                {status === 'Won' ? 'Pay now' : status === 'Outbid' ? 'Bid again' : 'View'}
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
