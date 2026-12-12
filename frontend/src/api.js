export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5003'

let onUnauthorized = null
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn
}

export const getToken = () => localStorage.getItem('token')

/** Turns "/uploads/x.png" or "/seed-images/y.svg" into a full URL. */
export function imgUrl(src) {
  if (!src) return ''
  return /^https?:\/\//i.test(src) ? src : `${API_URL}${src}`
}

/**
 * fetch wrapper: JSON or FormData body, bearer token, throws Error(message).
 */
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    })
  } catch {
    throw new Error('Unable to connect to server. Is the backend running?')
  }

  let data = {}
  try {
    data = await response.json()
  } catch {
    /* empty body */
  }

  if (!response.ok) {
    if (response.status === 401 && token && onUnauthorized) onUnauthorized()
    const err = new Error(data.message || `Request failed (${response.status})`)
    err.data = data
    throw err
  }
  return data
}
