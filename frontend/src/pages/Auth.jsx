import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { Logo } from '../components/Navbar.jsx'
import { emailPattern, passwordError } from '../utils.js'

function AuthShell({ children }) {
  return (
    <div className="auth">
      <aside className="auth-side">
        <Logo />
        <div className="auth-copy">
          <h1>Bid. <em>Win.</em><br />Own it.</h1>
          <p>Join the campus auction house — outbid the crowd or sell your own finds.</p>
        </div>
        <div className="auth-floats" aria-hidden="true">
          <div className="af af-1"><span>🎧</span><div><b>Headphones</b><small>₹2,900 · 3 bids</small></div></div>
          <div className="af af-2"><span>📷</span><div><b>Film camera</b><small>₹3,100 · 02h 14m</small></div></div>
          <div className="af af-3"><span>🏆</span><div><b>You won!</b><small>Pay within 48h</small></div></div>
        </div>
      </aside>
      <main className="auth-main">{children}</main>
    </div>
  )
}

export function Login() {
  const { setUser } = useApp()
  const navigate = useNavigate()
  const [loginType, setLoginType] = useState('user')
  const [form, setForm] = useState({ email: '', password: '' })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const isAdmin = loginType === 'admin'

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setMessage('')
    if (!emailPattern.test(form.email.trim())) return setMessage('Please enter a valid email address')
    if (!form.password) return setMessage('Password is required')
    setBusy(true)
    try {
      const d = await api('/auth/login', { method: 'POST', body: { email: form.email.trim(), password: form.password, loginType } })
      setUser(d.user, d.token)
      navigate(d.user.role === 'admin' ? '/admin' : '/explore', { replace: true })
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="segmented">
          <button type="button" className={!isAdmin ? 'active' : ''} onClick={() => { setLoginType('user'); setMessage('') }}>User login</button>
          <button type="button" className={isAdmin ? 'active' : ''} onClick={() => { setLoginType('admin'); setMessage('') }}>Admin login</button>
        </div>
        <h2>{isAdmin ? 'Admin sign in' : 'Welcome back'}</h2>
        <p className="muted">{isAdmin ? 'Manage users, listings and orders.' : 'Sign in to bid, buy and sell.'}</p>

        <label className="field"><span>Email</span>
          <input name="email" type="email" autoComplete="email" placeholder={isAdmin ? 'admin@bidbazaar.com' : 'you@example.com'} value={form.email} onChange={change} /></label>
        <label className="field"><span>Password</span>
          <input name="password" type="password" autoComplete="current-password" placeholder="Your password" value={form.password} onChange={change} /></label>

        {message && <p className="form-error" role="alert">{message}</p>}
        <button type="submit" className="btn btn-accent btn-block btn-lg" disabled={busy}>{busy ? 'Signing in…' : isAdmin ? 'Login as admin' : 'Login'}</button>

        {!isAdmin && (
          <p className="auth-alt">New here? <Link to="/register">Create an account</Link></p>
        )}
      </form>
    </AuthShell>
  )
}

export function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [message, setMessage] = useState({ type: '', text: '' })
  const [busy, setBusy] = useState(false)
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    const fail = (text) => setMessage({ type: 'error', text })
    if (form.name.trim().length < 2) return fail('Please enter your full name (at least 2 characters)')
    if (!emailPattern.test(form.email.trim())) return fail('Please enter a valid email address')
    const pw = passwordError(form.password)
    if (pw) return fail(pw)
    if (form.password !== form.confirm) return fail('Passwords do not match')

    setBusy(true)
    try {
      const d = await api('/auth/register', { method: 'POST', body: { name: form.name.trim(), email: form.email.trim(), password: form.password } })
      setMessage({ type: 'success', text: `${d.message}! Redirecting to login…` })
      setTimeout(() => navigate('/login'), 1200)
    } catch (err) {
      fail(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <form className="auth-card" onSubmit={submit} noValidate>
        <h2>Create your account</h2>
        <p className="muted">Start bidding in under a minute.</p>
        <label className="field"><span>Full name</span><input name="name" value={form.name} onChange={change} placeholder="Your name" /></label>
        <label className="field"><span>Email</span><input name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" /></label>
        <label className="field"><span>Password</span><input name="password" type="password" autoComplete="new-password" value={form.password} onChange={change} placeholder="At least 4 characters" />
          <small className="muted">Numbers only, letters only or both – your choice.</small></label>
        <label className="field"><span>Confirm password</span><input name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={change} placeholder="Re-enter password" /></label>
        {message.text && <p className={message.type === 'error' ? 'form-error' : 'form-success'} role="alert">{message.text}</p>}
        <button type="submit" className="btn btn-accent btn-block btn-lg" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        <p className="auth-alt">Already registered? <Link to="/login">Login</Link></p>
      </form>
    </AuthShell>
  )
}
