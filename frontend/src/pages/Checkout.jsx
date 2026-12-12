import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useApp } from '../context/AppContext.jsx'
import { formatPrice } from '../utils.js'
import AddressFields, { AddressText, EMPTY_ADDRESS, validateAddress } from '../components/AddressForm.jsx'
import { OrderSummary } from './Cart.jsx'

const PAYMENTS = ['Cash on Delivery', 'UPI', 'Card']

export default function Checkout() {
  const { user, cart, refreshCart, toast } = useApp()
  const navigate = useNavigate()
  const [saved, setSaved] = useState(null)
  const [selected, setSelected] = useState('new')
  const [address, setAddress] = useState({ ...EMPTY_ADDRESS, fullName: user?.name || '', phone: user?.mobile || '' })
  const [saveAddress, setSaveAddress] = useState(true)
  const [payment, setPayment] = useState(PAYMENTS[0])
  const [error, setError] = useState('')
  const [placing, setPlacing] = useState(false)

  useEffect(() => {
    api('/profile/addresses')
      .then((d) => {
        setSaved(d.addresses)
        if (d.addresses.length) {
          const def = d.addresses.find((a) => a.isDefault) || d.addresses[0]
          setSelected(def._id)
        }
      })
      .catch(() => setSaved([]))
  }, [])

  if (saved === null) return <div className="page"><p className="muted center-text">Loading…</p></div>

  if (cart.items.length === 0)
    return (
      <div className="page">
        <div className="empty">
          <div className="empty-icon">🛒</div>
          <h3>Your cart is empty</h3>
          <Link to="/explore" className="btn btn-primary">Go shopping</Link>
        </div>
      </div>
    )

  async function placeOrder() {
    setError('')
    const body = { paymentMethod: payment }
    if (selected === 'new') {
      const msg = validateAddress(address)
      if (msg) return setError(msg)
      body.address = address
      body.saveAddress = saveAddress
    } else {
      body.addressId = selected
    }
    setPlacing(true)
    try {
      const data = await api('/orders', { method: 'POST', body })
      await refreshCart()
      toast('Order placed successfully 🎉')
      navigate(`/order-success/${data.order._id}`, { replace: true })
    } catch (err) {
      setError(err.message)
      refreshCart()
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="page">
      <div className="page-head"><h1>Checkout</h1></div>
      <div className="two-col">
        <div className="stack">
          <section className="panel">
            <h2>1. Delivery address</h2>
            <div className="address-list">
              {saved.map((a) => (
                <label key={a._id} className={`address-option ${selected === a._id ? 'active' : ''}`}>
                  <input type="radio" name="addr" checked={selected === a._id} onChange={() => setSelected(a._id)} />
                  <div>
                    <span className="tag">{a.label}{a.isDefault ? ' · Default' : ''}</span>
                    <div><AddressText a={a} /></div>
                  </div>
                </label>
              ))}
              <label className={`address-option ${selected === 'new' ? 'active' : ''}`}>
                <input type="radio" name="addr" checked={selected === 'new'} onChange={() => setSelected('new')} />
                <div><strong>+ Deliver to a new address</strong></div>
              </label>
            </div>
            {selected === 'new' && (
              <div className="new-address">
                <AddressFields value={address} onChange={setAddress} />
                <label className="check">
                  <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                  Save this address to my profile
                </label>
              </div>
            )}
          </section>

          <section className="panel">
            <h2>2. Payment method</h2>
            <div className="pay-options">
              {PAYMENTS.map((p) => (
                <label key={p} className={`address-option ${payment === p ? 'active' : ''}`}>
                  <input type="radio" name="pay" checked={payment === p} onChange={() => setPayment(p)} />
                  <div><strong>{p}</strong>
                    <div className="muted small">
                      {p === 'Cash on Delivery' ? 'Pay when your order arrives' : 'Demo only – no real payment is taken'}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="panel summary">
          <h2>Order summary</h2>
          <ul className="mini-items">
            {cart.items.map((i) => (
              <li key={i.productId}>
                <span>{i.emoji} {i.name} × {i.quantity}</span>
                <span>{formatPrice(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <OrderSummary cart={cart} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="button" className="btn btn-primary btn-block" disabled={placing} onClick={placeOrder}>
            {placing ? 'Placing order…' : `Place Order · ${formatPrice(cart.total)}`}
          </button>
          <Link to="/cart" className="btn btn-ghost btn-block">Back to cart</Link>
        </aside>
      </div>
    </div>
  )
}
