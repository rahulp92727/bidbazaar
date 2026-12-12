import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { emailPattern, passwordError } from '../utils.js'
import '../styles/Register.css'

function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setOk(false)

    if (form.name.trim().length < 2) return setMessage('Please enter your full name (at least 2 characters)')
    if (!emailPattern.test(form.email.trim())) return setMessage('Please enter a valid email address')
    const pwMsg = passwordError(form.password)
    if (pwMsg) return setMessage(pwMsg)
    if (form.password !== form.confirm) return setMessage('Passwords do not match')

    setBusy(true)
    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: { name: form.name.trim(), email: form.email.trim(), password: form.password },
      })
      setOk(true)
      setMessage(`${data.message}! Redirecting to login…`)
      setForm({ name: '', email: '', password: '', confirm: '' })
      setTimeout(() => navigate('/login'), 1200)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="register-page">
      <div className="register-left">
        <div className="brand-content">
          <h1>StudentMart</h1>
          <h2>Your Student Shopping Destination</h2>
          <p>Create your account and start exploring StudentMart.</p>
        </div>
      </div>

      <div className="register-right">
        <div className="register-card">
          <h1>Create Account</h1>
          <p className="subtitle">Register to continue</p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="input-group">
              <label htmlFor="register-name">Full Name</label>
              <input
                id="register-name"
                type="text"
                name="name"
                placeholder="Enter your full name"
                value={form.name}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label htmlFor="register-email">Email Address</label>
              <input
                id="register-email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={form.email}
                onChange={handleChange}
              />
            </div>

            <div className="input-group">
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
              />
              <small className="field-hint">At least 6 characters, with a letter and a number.</small>
            </div>

            <div className="input-group">
              <label htmlFor="register-confirm">Confirm Password</label>
              <input
                id="register-confirm"
                type="password"
                name="confirm"
                placeholder="Re-enter your password"
                value={form.confirm}
                onChange={handleChange}
              />
            </div>

            {message && <p className={`register-message ${ok ? 'ok' : 'err'}`} role="status">{message}</p>}
            <button type="submit" className="register-button" disabled={busy}>{busy ? 'Creating…' : 'Create Account'}</button>
          </form>

          {(
            <div className="login-link">
              <span>Already have an account?</span>
              <button type="button" onClick={() => navigate('/login')}>Login</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Register
