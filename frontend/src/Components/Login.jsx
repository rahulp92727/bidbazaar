import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { emailPattern } from '../utils.js'
import '../styles/Login.css'

function Login() {
  const { setUser } = useApp()
  const navigate = useNavigate()
  const [loginType, setLoginType] = useState('user')
  const [form, setForm] = useState({ email: '', password: '' })
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  function handleTabSwitch(type) {
    setLoginType(type)
    setMessage('')
    setForm({ email: '', password: '' })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setIsSubmitting(true)

    if (!emailPattern.test(form.email.trim())) {
      setMessage('Please enter a valid email address')
      setIsSubmitting(false)
      return
    }
    if (!form.password) {
      setMessage('Password is required')
      setIsSubmitting(false)
      return
    }

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: { ...form, email: form.email.trim(), loginType },
      })
      setUser(data.user, data.token)
      navigate(data.user.role === 'admin' ? '/admin' : '/', { replace: true })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const isAdmin = loginType === 'admin'

  return (
    <div className={`login-page ${isAdmin ? 'admin-mode' : ''}`}>
      <div className="login-card">
        <div className="login-header-row">
          <div className="login-logo">StudentMart</div>
          <span className={`role-pill ${isAdmin ? 'admin' : 'user'}`}>
            {isAdmin ? 'Admin Portal' : 'User Portal'}
          </span>
        </div>

        <div className="login-tabs" role="tablist" aria-label="Login type">
          <button
            type="button"
            role="tab"
            aria-selected={!isAdmin}
            className={`login-tab ${!isAdmin ? 'active' : ''}`}
            onClick={() => handleTabSwitch('user')}
          >
            User Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isAdmin}
            className={`login-tab ${isAdmin ? 'active admin' : ''}`}
            onClick={() => handleTabSwitch('admin')}
          >
            Admin Login
          </button>
        </div>

        <h1>{isAdmin ? 'Admin Sign In' : 'Welcome Back!'}</h1>
        <p className="login-subtitle">
          {isAdmin
            ? 'Manage orders, products & customers'
            : 'Login to shop and track your StudentMart orders'}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="login-input-group">
            <label htmlFor="login-email">
              {isAdmin ? 'Admin Email' : 'Email Address'}
            </label>
            <input
              id="login-email"
              type="email"
              name="email"
              placeholder={
                isAdmin ? 'admin@studentmart.com' : 'Enter your email'
              }
              value={form.email}
              onChange={handleChange}

            />
          </div>

          <div className="login-input-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}

            />
          </div>

          {message && (
            <p className="login-message" role="alert">
              {message}
            </p>
          )}
          <button
            type="submit"
            className={`login-button ${isAdmin ? 'admin' : ''}`}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'Signing in...'
              : isAdmin
                ? 'Login as Admin'
                : 'Login as User'}
          </button>
        </form>

        {isAdmin ? (
          <div className="admin-hint">
            Only administrator accounts can manage the store.
          </div>
        ) : (
          <div className="register-link">
            <span>Don’t have an account?</span>
            <button type="button" onClick={() => navigate('/register')}>
              Create Account
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Login
