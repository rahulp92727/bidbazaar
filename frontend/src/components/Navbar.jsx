import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import { imgUrl } from '../api.js'

export function Logo({ light = true, to = '/' }) {
  return (
    <Link to={to} className={`logo ${light ? 'logo-light' : ''}`}>
      <span className="logo-mark">⚖</span>
      <span>Bid<b>Bazaar</b></span>
    </Link>
  )
}

function Avatar({ user, size = 36 }) {
  return user?.profilePicture ? (
    <img className="avatar" style={{ width: size, height: size }} src={imgUrl(user.profilePicture)} alt="" />
  ) : (
    <span className="avatar avatar-text" style={{ width: size, height: size }}>
      {(user?.name || '?')[0].toUpperCase()}
    </span>
  )
}

export default function Navbar() {
  const { user, cart, logout } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const isAdmin = user?.role === 'admin'

  // close the dropdown on outside click
  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  async function handleLogout() {
    setOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  const cls = ({ isActive }) => `nav-link ${isActive ? 'active' : ''}`

  return (
    <header className="navbar">
      <Logo to="/explore" />
      <nav className="nav-links">
        <NavLink to="/explore" end className={cls}>Explore</NavLink>
        <NavLink to="/my-bids" className={cls}>My Bids</NavLink>
        <NavLink to="/sell" className={cls}>Sell</NavLink>
        <NavLink to="/orders" className={cls}>Orders</NavLink>
        {isAdmin && <NavLink to="/admin" className={cls}>Admin</NavLink>}
      </nav>
      <div className="nav-right">
        <Link to="/cart" className="cart-btn" aria-label="Cart">
          🛒{cart.itemCount > 0 && <span className="cart-badge">{cart.itemCount}</span>}
        </Link>
        <div className="user-menu" ref={menuRef}>
          <button type="button" className="user-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            <Avatar user={user} />
            <span className="user-name">{user?.name?.split(' ')[0]}</span>
            <span className="caret">▾</span>
          </button>
          {open && (
            <div className="dropdown" role="menu">
              <div className="dropdown-head">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </div>
              <Link to="/profile" onClick={() => setOpen(false)}>👤 My Profile</Link>
              <Link to="/my-bids" onClick={() => setOpen(false)}>🔨 My Bids</Link>
              <Link to="/sell" onClick={() => setOpen(false)}>🏷️ My Listings</Link>
              <Link to="/orders" onClick={() => setOpen(false)}>📦 My Orders</Link>
              <button type="button" onClick={handleLogout}>↩ Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
