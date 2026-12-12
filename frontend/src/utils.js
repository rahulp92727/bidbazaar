export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const mobilePattern = /^[+]?[\d\s()-]{7,18}$/

export function formatPrice(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

export function formatDate(d, withTime = true) {
  if (!d) return ''
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function passwordError(password) {
  if (!password) return 'Password is required'
  if (password.length < 6) return 'Password must be at least 6 characters'
  if (password.length > 128) return 'Password must be 128 characters or fewer'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    return 'Password must contain at least one letter and one number'
  return ''
}

export const ORDER_STEPS = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered']
export const ORDER_STATUSES = [...ORDER_STEPS, 'Cancelled']

export function statusClass(status) {
  return 'status-' + String(status).toLowerCase().replace(/\s+/g, '-')
}
