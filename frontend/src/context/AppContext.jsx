import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api, setUnauthorizedHandler } from '../api.js'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

function readStoredUser() {
  if (!localStorage.getItem('token')) return null
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

const EMPTY_CART = { items: [], itemCount: 0, subtotal: 0, shippingFee: 0, total: 0 }

export function AppProvider({ children }) {
  const [user, setUserState] = useState(readStoredUser)
  const [cart, setCart] = useState(EMPTY_CART)
  const [toasts, setToasts] = useState([])
  const toastId = useRef(0)

  const toast = useCallback((text, type = 'success') => {
    const id = ++toastId.current
    setToasts((t) => [...t, { id, text, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])

  const setUser = useCallback((u, token) => {
    if (token) localStorage.setItem('token', token)
    if (u) {
      // Keep the stored copy small: large base64 photos / address lists are re-fetched on load.
      // eslint-disable-next-line no-unused-vars
      const { profilePicture, addresses, ...slim } = u
      try {
        localStorage.setItem('user', JSON.stringify(slim))
      } catch {
        /* storage full – ignore */
      }
    }
    setUserState(u)
  }, [])

  const clearSession = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUserState(null)
    setCart(EMPTY_CART)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      /* token may already be invalid – still log out locally */
    }
    clearSession()
  }, [clearSession])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
    })
  }, [clearSession])

  const refreshCart = useCallback(async () => {
    try {
      const data = await api('/cart')
      setCart(data.cart)
    } catch {
      /* ignore */
    }
  }, [])

  // Load the cart + latest profile whenever someone is logged in
  useEffect(() => {
    if (!user) return
    refreshCart()
    api('/profile')
      .then((d) => setUser(d.user))
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const value = useMemo(
    () => ({ user, setUser, logout, cart, setCart, refreshCart, toast }),
    [user, setUser, logout, cart, refreshCart, toast],
  )

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  )
}
