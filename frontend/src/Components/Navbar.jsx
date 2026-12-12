import { NavLink, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'

export default function Navbar() {
  const { user, cart, logout } = useApp()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'admin'

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const cls = ({ isActive }) => `nav-link ${isActive ? 'active' : ''}`

  return (
    <header className="navbar">
      <div className="nav-left">
        <span className="nav-logo">StudentMart</span>
        {isAdmin && <span className="nav-badge">Admin</span>}
      </div>
      <nav className="nav-links">
        <NavLink to="/" end className={cls}>Shop</NavLink>
        <NavLink to="/cart" className={cls}>
          Cart {cart.itemCount > 0 && <span className="cart-badge">{cart.itemCount}</span>}
        </NavLink>
        <NavLink to="/orders" className={cls}>My Orders</NavLink>
        <NavLink to="/profile" className={cls}>Profile</NavLink>
        {isAdmin && <NavLink to="/admin" className={cls}>Admin</NavLink>}
      </nav>
      <div className="nav-right">
        <span className="nav-user">
          {user?.profilePicture ? (
            <img src={user.profilePicture} alt="" className="nav-avatar" />
          ) : (
            <span className="nav-avatar nav-avatar-text">{(user?.name || '?')[0].toUpperCase()}</span>
          )}
          <span className="nav-username">{user?.name}</span>
        </span>
        <button type="button" className="nav-logout" onClick={handleLogout}>Logout</button>
      </div>
    </header>
  )
}
