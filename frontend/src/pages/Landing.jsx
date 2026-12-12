import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import useInView from '../hooks/useInView.js'
import useCountUp from '../hooks/useCountUp.js'
import Countdown from '../components/Countdown.jsx'
import ProductImage from '../components/ProductImage.jsx'
import Reveal from '../components/Reveal.jsx'
import { Logo } from '../components/Navbar.jsx'
import { formatPrice, firstImage } from '../utils.js'
import '../styles/landing.css'

const CATS = ['📷 Vintage', '🎮 Gaming', '🎧 Electronics', '👟 Fashion', '🎸 Music', '🏏 Collectibles', '🪔 Home Decor', '🧘 Fitness', '✏️ Stationery', '🎒 Accessories']

const STEPS = [
  ['01', 'Find a drop', 'Browse live auctions and fixed-price deals from students across campus.'],
  ['02', 'Place your bid', 'Outbid the leader in one tap. Last-second bids extend the clock, so it stays fair.'],
  ['03', 'Win & pay', 'The highest bidder gets the item in their cart at the winning price. Track it to your door.'],
]

const BENTO = [
  ['🔨', 'Real-time bidding', 'Live countdowns, instant bid history and "outbid" alerts that refresh by themselves.', 'bento-a'],
  ['🛡️', 'Fair by design', 'The server validates every bid atomically — no double wins, ever.', 'bento-b'],
  ['⏱️', 'Anti-sniping clock', 'A bid in the last 2 minutes adds 2 more. No more unfair last-second steals.', 'bento-c'],
  ['🏷️', 'Buy it now too', 'Prefer certainty? Add fixed-price items to your cart and check out.', 'bento-d'],
  ['📦', 'Track every order', 'Placed → Packed → Shipped → Delivered, with a status timeline.', 'bento-e'],
  ['🚀', 'Sell in a minute', 'List with up to 5 photos, pick fixed price or auction, set a timer, done.', 'bento-f'],
]

function Counter({ value, label, suffix = '' }) {
  const [ref, inView] = useInView({ threshold: 0.4 })
  const n = useCountUp(value, inView)
  return (
    <div ref={ref} className="lp-stat">
      <strong>{n.toLocaleString('en-IN')}{suffix}</strong>
      <span>{label}</span>
    </div>
  )
}

export default function Landing() {
  const { user } = useApp()
  const [data, setData] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const stageRef = useRef(null)

  useEffect(() => {
    api('/public/landing').then(setData).catch(() => setData({ auctions: [], categories: [], stats: {} }))
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // 3D tilt on the hero card
  function tilt(e) {
    const el = stageRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${(-y * 14).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * 18).toFixed(2)}deg`)
  }
  const untilt = () => {
    const el = stageRef.current
    if (el) {
      el.style.setProperty('--rx', '0deg')
      el.style.setProperty('--ry', '0deg')
    }
  }

  const auctions = data?.auctions || []
  const hero = auctions[0]
  const stats = data?.stats || {}
  const enter = user ? '/explore' : '/register'

  return (
    <div className="lp">
      {/* ---------- Nav ---------- */}
      <header className={`lp-nav ${scrolled ? 'solid' : ''}`}>
        <Logo />
        <nav className="lp-links">
          <a href="#live">Live now</a>
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
        </nav>
        <div className="lp-nav-cta">
          {user ? (
            <Link to="/explore" className="btn btn-accent">Open marketplace →</Link>
          ) : (
            <>
              <Link to="/login" className="lp-login">Login</Link>
              <Link to="/register" className="btn btn-accent">Get started</Link>
            </>
          )}
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="lp-hero">
        <div className="lp-blob b1" /><div className="lp-blob b2" /><div className="lp-blob b3" />
        <div className="lp-grid" />

        <div className="lp-hero-inner">
          <div className="lp-copy">
            <span className="lp-badge"><i className="live-dot" /> {stats.liveAuctions ?? 0} auctions live right now</span>
            <h1 className="lp-title" aria-label="Bid. Win. Own it.">
              <span className="line"><span style={{ '--d': '0ms' }}>Bid.</span></span>
              <span className="line"><span className="grad" style={{ '--d': '120ms' }}>Win.</span></span>
              <span className="line"><span style={{ '--d': '240ms' }}>Own it.</span></span>
            </h1>
            <p className="lp-sub">
              The campus auction house. Chase rare finds with live bidding, or grab everyday essentials at a fixed price — all in one place.
            </p>
            <div className="lp-cta">
              <Link to={enter} className="btn btn-accent btn-lg glow">{user ? 'Open marketplace' : 'Start bidding free'}</Link>
              <a href="#live" className="btn btn-glass btn-lg">▶ See live auctions</a>
            </div>
            <div className="lp-proof">
              <div className="lp-faces">
                {['🧑‍🎓', '👩‍💻', '🧑‍🎨', '👨‍🔬'].map((f, i) => <span key={i}>{f}</span>)}
              </div>
              <p><b>{(stats.members ?? 0).toLocaleString('en-IN')}+</b> students are already bidding</p>
            </div>
          </div>

          <div className="lp-stage" ref={stageRef} onMouseMove={tilt} onMouseLeave={untilt}>
            <div className="live-card">
              <div className="lc-top">
                <span className="lc-live"><i className="live-dot" /> LIVE AUCTION</span>
                <span className="lc-bids">{hero ? hero.auction.bidCount : 3} bids</span>
              </div>
              <div className="lc-img">
                <ProductImage src={hero ? firstImage(hero) : ''} emoji={hero?.emoji || '📷'} alt={hero?.name || 'Featured auction'} />
              </div>
              <h3>{hero?.name || 'Vintage 35mm Film Camera'}</h3>
              <div className="lc-row">
                <div>
                  <small>Current bid</small>
                  <strong>{formatPrice(hero?.currentPrice || 2800)}</strong>
                </div>
                <div>
                  <small>Ends in</small>
                  {hero ? <Countdown endsAt={hero.auction.endsAt} variant="big" /> : <span className="cd">02h 59m</span>}
                </div>
              </div>
              <Link to={hero ? `/product/${hero._id}` : enter} className="btn btn-accent btn-block lc-btn">
                Bid {formatPrice((hero?.currentPrice || 2800) + (hero?.auction.minIncrement || 100))} <span className="ripple" />
              </Link>
            </div>

            <div className="chip-float c1">🔨 <b>Priya</b> bid ₹3,100</div>
            <div className="chip-float c2">⏱ +2 min added</div>
            <div className="chip-float c3">🏆 <b>Rahul</b> won Sneakers</div>
          </div>
        </div>

        <a href="#cats" className="lp-scroll" aria-label="Scroll down"><span /></a>
      </section>

      {/* ---------- Category marquee ---------- */}
      <section className="lp-marquee" id="cats" aria-hidden="true">
        <div className="mq-row">
          {[...CATS, ...CATS].map((c, i) => <span key={i}>{c}</span>)}
        </div>
        <div className="mq-row rev">
          {[...CATS].reverse().concat([...CATS].reverse()).map((c, i) => <span key={i} className="alt">{c}</span>)}
        </div>
      </section>

      {/* ---------- Live now ---------- */}
      <section className="lp-section" id="live">
        <Reveal className="lp-head">
          <span className="lp-eyebrow">Ending soon</span>
          <h2>Live right now</h2>
          <p>Jump into an auction before the clock runs out.</p>
        </Reveal>
        {auctions.length === 0 ? (
          <p className="lp-muted center">New auctions drop daily — check back soon.</p>
        ) : (
          <div className="lp-rail">
            {auctions.map((a, i) => (
              <Reveal key={a._id} delay={i * 60} className="rail-item">
                <Link to={`/product/${a._id}`} className="lp-card">
                  <div className="lp-card-img">
                    <ProductImage src={firstImage(a)} emoji={a.emoji} alt={a.name} />
                    <span className="lp-card-time"><Countdown endsAt={a.auction.endsAt} /></span>
                  </div>
                  <div className="lp-card-body">
                    <span className="lp-card-cat">{a.category}</span>
                    <h3>{a.name}</h3>
                    <div className="lp-card-row">
                      <div><small>{a.auction.bidCount ? 'Current bid' : 'Starting bid'}</small><strong>{formatPrice(a.currentPrice)}</strong></div>
                      <span className="lp-pill">{a.auction.bidCount} bids</span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* ---------- How it works ---------- */}
      <section className="lp-section lp-how" id="how">
        <Reveal className="lp-head">
          <span className="lp-eyebrow">Simple as 1-2-3</span>
          <h2>How BidBazaar works</h2>
        </Reveal>
        <div className="how-grid">
          {STEPS.map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 120} className="how-step">
              <span className="how-num">{n}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Bento features ---------- */}
      <section className="lp-section" id="features">
        <Reveal className="lp-head">
          <span className="lp-eyebrow">Why BidBazaar</span>
          <h2>Built for fair, fast bidding</h2>
        </Reveal>
        <div className="bento">
          {BENTO.map(([icon, title, text, cls], i) => (
            <Reveal key={title} delay={i * 70} className={`bento-tile ${cls}`}>
              <span className="bento-icon">{icon}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Stats ---------- */}
      <section className="lp-stats">
        <Counter value={stats.liveAuctions || 0} label="Live auctions" />
        <Counter value={stats.totalBids || 0} label="Bids placed" />
        <Counter value={stats.items || 0} label="Items listed" />
        <Counter value={stats.members || 0} label="Members" />
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="lp-final">
        <Reveal>
          <h2>Your next win is one bid away.</h2>
          <p>Join BidBazaar free — bid, buy and sell in minutes.</p>
          <div className="lp-cta center">
            <Link to={enter} className="btn btn-dark btn-lg">{user ? 'Open marketplace' : 'Create free account'}</Link>
            {!user && <Link to="/login" className="btn btn-ghost-dark btn-lg">I already have an account</Link>}
          </div>
        </Reveal>
      </section>

      <footer className="lp-footer">
        <Logo />
        <p>Bid. Win. Own it. · A full-stack MERN auction marketplace.</p>
      </footer>
    </div>
  )
}
