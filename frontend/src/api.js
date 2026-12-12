export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002'

let onUnauthorized = null
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn
}

export function getToken() {
  return localStorage.getItem('token')
}

/** Small fetch wrapper: adds the bearer token, parses JSON, throws Error(message). */
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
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
    throw new Error(data.message || `Request failed (${response.status})`)
  }
  return data
}
