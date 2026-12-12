import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import Countdown from './Countdown.jsx'
import { formatPrice } from '../utils.js'

/** Everything to do with bidding on one auction product. */
export default function BidPanel({ product: p, onBidPlaced }) {
  const { user, toast } = useApp()
  const a = p.auction
  const min = p.minNextBid
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSeller = String(p.seller) === String(user.id)
  const iAmLeading = a.highestBidder && String(a.highestBidder) === String(user.id)
  const ended = p.ended

  async function submit(value) {
    setError('')
    const bid = Number(value)
    if (!Number.isFinite(bid) || bid <= 0) return setError('Enter a valid bid amount')
    if (bid < min) return setError(`Your bid must be at least ${formatPrice(min)}`)
    setBusy(true)
    try {
      const d = await api(`/products/${p._id}/bids`, { method: 'POST', body: { amount: bid } })
      toast(d.message)
      setAmount('')
      onBidPlaced(d.product)
    } catch (err) {
      setError(err.message)
      onBidPlaced() // refresh – someone may have outbid us in the meantime
    } finally {
      setBusy(false)
    }
  }

  if (ended) {
    return (
      <div className="bid-panel ended">
        <h3>Auction ended</h3>
        {a.bidCount > 0 ? (
          <p>
            Won by <strong>{iAmLeading ? 'you 🎉' : a.highestBidderName}</strong> for <strong>{formatPrice(a.currentBid)}</strong>.
          </p>
        ) : (
          <p className="muted">This auction ended without any bids.</p>
        )}
        {iAmLeading && (
          <Link to="/cart" className="btn btn-accent btn-block">Pay now – item is in your cart</Link>
        )}
      </div>
    )
  }

  return (
    <div className="bid-panel">
      <div className="bid-top">
        <div>
          <small>{a.bidCount ? 'Current bid' : 'Starting bid'}</small>
          <div className="bid-amount">{formatPrice(p.currentPrice)}</div>
          <span className="muted small">{a.bidCount} bid{a.bidCount !== 1 && 's'}{a.highestBidderName ? ` · leader: ${iAmLeading ? 'You' : a.highestBidderName}` : ''}</span>
        </div>
        <div>
          <small>Time left</small>
          <Countdown endsAt={a.endsAt} variant="big" />
        </div>
      </div>

      {iAmLeading && <div className="banner banner-ok">✅ You're the highest bidder!</div>}
      {!iAmLeading && a.bidCount > 0 && p._outbid && <div className="banner banner-warn">⚠️ You've been outbid</div>}

      {isSeller ? (
        <p className="hint">This is your listing, so you can't bid on it.</p>
      ) : (
        <>
          <div className="quick-bids">
            {[min, min + a.minIncrement, min + a.minIncrement * 4].map((v, i) => (
              <button key={i} type="button" className="chip" disabled={busy} onClick={() => submit(v)}>
                Bid {formatPrice(v)}
              </button>
            ))}
          </div>
          <form
            className="bid-form"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              submit(amount)
            }}
          >
            <div className="bid-input">
              <span>₹</span>
              <input
                type="number"
                inputMode="numeric"
                min={min}
                step="1"
                placeholder={`${min} or more`}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-label="Your bid"
              />
            </div>
            <button type="submit" className="btn btn-accent" disabled={busy}>
              {busy ? 'Bidding…' : 'Place bid'}
            </button>
          </form>
          {error && <p className="form-error" role="alert">{error}</p>}
          <p className="muted small">
            Minimum next bid {formatPrice(min)} · increments of {formatPrice(a.minIncrement)}. A bid in the final 2 minutes extends the auction by 2 minutes.
          </p>
        </>
      )}
    </div>
  )
}
