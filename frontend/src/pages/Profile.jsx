import { useRef, useState } from 'react'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { emailPattern, mobilePattern, passwordError, formatDate } from '../utils.js'
import AddressFields, { AddressText, EMPTY_ADDRESS, validateAddress } from '../Components/AddressForm.jsx'

function toForm(u) {
  return {
    name: u?.name || '', email: u?.email || '', mobile: u?.mobile || '', usn: u?.usn || '',
    department: u?.department || '', address: u?.address || '', bio: u?.bio || '',
  }
}

function Feedback({ f }) {
  return f.text ? <p className={f.type === 'error' ? 'form-error' : 'form-success'} role="alert">{f.text}</p> : null
}

export default function Profile() {
  const { user, setUser, toast } = useApp()
  const [tab, setTab] = useState('view')
  const [form, setForm] = useState(toForm(user))
  const [fb, setFb] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)
  const fileRef = useRef(null)

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [pwFb, setPwFb] = useState({ type: '', text: '' })
  const [pwBusy, setPwBusy] = useState(false)

  const [addrForm, setAddrForm] = useState(null) // null | {id?, ...fields}
  const [addrFb, setAddrFb] = useState({ type: '', text: '' })

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  function openTab(t) {
    setFb({ type: '', text: '' })
    setPwFb({ type: '', text: '' })
    setAddrFb({ type: '', text: '' })
    setAddrForm(null)
    if (t === 'edit') setForm(toForm(user))
    if (t === 'password') setPw({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setTab(t)
  }

  function validateProfile() {
    if (form.name.trim().length < 2) return 'Full name must be at least 2 characters'
    if (!emailPattern.test(form.email.trim())) return 'Please enter a valid email address'
    if (form.mobile.trim() && !mobilePattern.test(form.mobile.trim())) return 'Please enter a valid mobile number (7–18 digits)'
    if (form.usn.trim() && !/^[A-Za-z0-9]{6,20}$/.test(form.usn.trim())) return 'USN must be 6–20 letters/digits with no spaces'
    if (form.bio.length > 300) return 'Bio must be 300 characters or fewer'
    return ''
  }

  async function saveProfile(e) {
    e.preventDefault()
    const msg = validateProfile()
    if (msg) return setFb({ type: 'error', text: msg })
    setSaving(true)
    try {
      const d = await api('/profile', { method: 'PUT', body: form })
      setUser(d.user, d.token)
      toast(d.message)
      openTab('view')
    } catch (err) {
      setFb({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function savePassword(e) {
    e.preventDefault()
    if (!pw.currentPassword) return setPwFb({ type: 'error', text: 'Enter your current password' })
    const msg = passwordError(pw.newPassword)
    if (msg) return setPwFb({ type: 'error', text: msg.replace('Password', 'New password') })
    if (pw.newPassword === pw.currentPassword) return setPwFb({ type: 'error', text: 'New password must be different from the current one' })
    if (pw.newPassword !== pw.confirmPassword) return setPwFb({ type: 'error', text: 'New passwords do not match' })
    setPwBusy(true)
    try {
      const d = await api('/profile/change-password', { method: 'PUT', body: pw })
      setPw({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setPwFb({ type: 'success', text: d.message })
    } catch (err) {
      setPwFb({ type: 'error', text: err.message })
    } finally {
      setPwBusy(false)
    }
  }

  function pickPicture(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(file.type)) return toast('Please choose a PNG, JPG, GIF or WEBP image', 'error')
    if (file.size > 2 * 1024 * 1024) return toast('Image must be under 2 MB', 'error')
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const d = await api('/profile/picture', { method: 'POST', body: { profilePicture: reader.result } })
        setUser(d.user, d.token)
        toast(d.message)
      } catch (err) {
        toast(err.message, 'error')
      }
    }
    reader.readAsDataURL(file)
  }

  async function removePicture() {
    try {
      const d = await api('/profile/picture', { method: 'DELETE' })
      setUser(d.user)
      toast(d.message)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  async function saveAddress(e) {
    e.preventDefault()
    const msg = validateAddress(addrForm)
    if (msg) return setAddrFb({ type: 'error', text: msg })
    try {
      const { _id, ...body } = addrForm
      const d = _id
        ? await api(`/profile/addresses/${_id}`, { method: 'PUT', body })
        : await api('/profile/addresses', { method: 'POST', body })
      setUser({ ...user, addresses: d.addresses })
      toast(d.message)
      setAddrForm(null)
      setAddrFb({ type: '', text: '' })
    } catch (err) {
      setAddrFb({ type: 'error', text: err.message })
    }
  }

  async function deleteAddress(a) {
    if (!window.confirm('Delete this address?')) return
    try {
      const d = await api(`/profile/addresses/${a._id}`, { method: 'DELETE' })
      setUser({ ...user, addresses: d.addresses })
      toast(d.message)
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  async function makeDefault(a) {
    try {
      const { _id, isDefault, ...rest } = a
      const d = await api(`/profile/addresses/${_id}`, { method: 'PUT', body: { ...rest, isDefault: true } })
      setUser({ ...user, addresses: d.addresses })
      toast('Default address updated')
    } catch (err) {
      toast(err.message, 'error')
    }
  }

  const addresses = user.addresses || []
  const rows = [
    ['Full name', user.name], ['Email', user.email], ['Mobile', user.mobile], ['USN', user.usn],
    ['Department', user.department], ['Address', user.address], ['Bio', user.bio],
    ['Member since', formatDate(user.createdAt, false)],
  ]

  return (
    <div className="page">
      <div className="page-head"><h1>My Profile</h1></div>
      <div className="profile-layout">
        <aside className="panel profile-side">
          <div className="avatar-xl">
            {user.profilePicture ? <img src={user.profilePicture} alt="Profile" /> : <span>{user.name?.[0]?.toUpperCase()}</span>}
          </div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <span className="nav-badge">{user.role === 'admin' ? 'Administrator' : 'Student'}</span>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={pickPicture} />
          <button type="button" className="btn btn-ghost btn-block" onClick={() => fileRef.current.click()}>Change photo</button>
          {user.profilePicture && <button type="button" className="link-btn danger" onClick={removePicture}>Remove photo</button>}
        </aside>

        <section className="panel">
          <div className="tabs" role="tablist">
            {[['view', 'Profile'], ['edit', 'Edit Profile'], ['password', 'Change Password'], ['addresses', 'Addresses']].map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => openTab(k)}>
                {label}
              </button>
            ))}
          </div>

          {tab === 'view' && (
            <dl className="detail-list">
              {rows.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v || <span className="muted">Not provided</span>}</dd></div>
              ))}
            </dl>
          )}

          {tab === 'edit' && (
            <form onSubmit={saveProfile} noValidate>
              <div className="form-grid">
                <label className="field"><span>Full name *</span><input name="name" value={form.name} onChange={change} /></label>
                <label className="field"><span>Email *</span><input name="email" type="email" value={form.email} onChange={change} /></label>
                <label className="field"><span>Mobile</span><input name="mobile" value={form.mobile} onChange={change} inputMode="tel" /></label>
                <label className="field"><span>USN</span><input name="usn" value={form.usn} onChange={change} /></label>
                <label className="field span-2"><span>Department</span><input name="department" value={form.department} onChange={change} /></label>
                <label className="field span-2"><span>Address</span><input name="address" value={form.address} onChange={change} /></label>
                <label className="field span-2"><span>Bio ({form.bio.length}/300)</span>
                  <textarea name="bio" rows={3} maxLength={300} value={form.bio} onChange={change} /></label>
              </div>
              <Feedback f={fb} />
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => openTab('view')}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
              </div>
            </form>
          )}

          {tab === 'password' && (
            <form onSubmit={savePassword} noValidate className="narrow-form">
              <label className="field"><span>Current password</span>
                <input type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></label>
              <label className="field"><span>New password</span>
                <input type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
                <small className="muted">At least 6 characters, with a letter and a number.</small></label>
              <label className="field"><span>Confirm new password</span>
                <input type="password" autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} /></label>
              <Feedback f={pwFb} />
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={pwBusy}>{pwBusy ? 'Updating…' : 'Update password'}</button>
              </div>
            </form>
          )}

          {tab === 'addresses' && (
            <div>
              {!addrForm && (
                <>
                  <div className="address-list">
                    {addresses.length === 0 && <p className="muted">No saved addresses yet.</p>}
                    {addresses.map((a) => (
                      <div key={a._id} className="address-card">
                        <div>
                          <span className="tag">{a.label}{a.isDefault ? ' · Default' : ''}</span>
                          <div><AddressText a={a} /></div>
                        </div>
                        <div className="address-actions">
                          {!a.isDefault && <button type="button" className="link-btn" onClick={() => makeDefault(a)}>Set default</button>}
                          <button type="button" className="link-btn" onClick={() => { setAddrFb({ type: '', text: '' }); setAddrForm({ ...EMPTY_ADDRESS, ...a }) }}>Edit</button>
                          <button type="button" className="link-btn danger" onClick={() => deleteAddress(a)}>Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="btn btn-primary" onClick={() => { setAddrFb({ type: '', text: '' }); setAddrForm({ ...EMPTY_ADDRESS, fullName: user.name, phone: user.mobile || '' }) }}>
                    + Add address
                  </button>
                </>
              )}
              {addrForm && (
                <form onSubmit={saveAddress} noValidate>
                  <h3>{addrForm._id ? 'Edit address' : 'New address'}</h3>
                  <AddressFields value={addrForm} onChange={setAddrForm} />
                  <Feedback f={addrFb} />
                  <div className="form-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => setAddrForm(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Save address</button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
