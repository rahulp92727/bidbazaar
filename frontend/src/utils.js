export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const mobilePattern = /^[+]?[\d\s()-]{7,18}$/

export const formatPrice = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

export function formatDate(d, withTime = true) {
  if (!d) return ''
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function timeAgo(d) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000))
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export function passwordError(password) {
  if (!password) return 'Password is required'
  if (password.length < 4) return 'Password must be at least 4 characters'
  if (password.length > 72) return 'Password must be 72 characters or fewer'
  return '' // digits-only, letters-only or mixed are all fine
}

export const ORDER_STEPS = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered']
export const ORDER_STATUSES = [...ORDER_STEPS, 'Cancelled']
export const statusClass = (s) => 'status-' + String(s).toLowerCase().replace(/\s+/g, '-')

/** Product the card/image components understand: first image or emoji fallback. */
export const firstImage = (p) => (p?.images && p.images[0]) || p?.image || ''
