import { mobilePattern } from '../utils.js'

export const EMPTY_ADDRESS = {
  label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '',
}

export function validateAddress(a) {
  if (!a.fullName.trim()) return 'Full name is required'
  if (!mobilePattern.test(a.phone.trim())) return 'Enter a valid phone number'
  if (!a.line1.trim()) return 'Address line 1 is required'
  if (!a.city.trim()) return 'City is required'
  if (!a.state.trim()) return 'State is required'
  if (!/^\d{6}$/.test(a.pincode.trim())) return 'Pincode must be 6 digits'
  return ''
}

/** Controlled address fields. Parent owns the state. */
export default function AddressFields({ value, onChange }) {
  const set = (e) => onChange({ ...value, [e.target.name]: e.target.value })
  return (
    <div className="form-grid">
      <label className="field"><span>Label</span>
        <select name="label" value={value.label} onChange={set}>
          <option>Home</option><option>Hostel</option><option>Office</option><option>Other</option>
        </select>
      </label>
      <label className="field"><span>Full name *</span>
        <input name="fullName" value={value.fullName} onChange={set} /></label>
      <label className="field"><span>Phone *</span>
        <input name="phone" value={value.phone} onChange={set} inputMode="tel" /></label>
      <label className="field"><span>Pincode *</span>
        <input name="pincode" value={value.pincode} onChange={set} maxLength={6} inputMode="numeric" /></label>
      <label className="field span-2"><span>Address line 1 *</span>
        <input name="line1" value={value.line1} onChange={set} placeholder="House / hostel block, street" /></label>
      <label className="field span-2"><span>Address line 2</span>
        <input name="line2" value={value.line2} onChange={set} placeholder="Landmark (optional)" /></label>
      <label className="field"><span>City *</span>
        <input name="city" value={value.city} onChange={set} /></label>
      <label className="field"><span>State *</span>
        <input name="state" value={value.state} onChange={set} /></label>
    </div>
  )
}

export function AddressText({ a }) {
  return (
    <>
      <strong>{a.fullName}</strong> · {a.phone}
      <br />
      {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} – {a.pincode}
    </>
  )
}
