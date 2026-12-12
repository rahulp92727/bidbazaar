import { useEffect, useMemo, useState } from 'react'
import { api, imgUrl } from '../api.js'
import Modal from './Modal.jsx'

const SUGGESTED = ['Electronics', 'Fashion', 'Vintage', 'Collectibles', 'Gaming', 'Music', 'Home Decor', 'Books', 'Fitness', 'Stationery', 'Accessories']
const DURATIONS = [
  [5, '5 minutes (demo)'],
  [60, '1 hour'],
  [360, '6 hours'],
  [1440, '1 day'],
  [4320, '3 days'],
  [10080, '7 days'],
]
const MAX_IMAGES = 5
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

/** Create / edit a listing (fixed price or auction) with up to 5 images. */
export default function ProductForm({ product, categories = [], onClose, onSaved }) {
  const editing = !!product
  const hasBids = editing && product.listingType === 'auction' && product.auction.bidCount > 0
  const [form, setForm] = useState({
    name: product?.name || '',
    category: product?.category || '',
    emoji: product?.emoji || '🛍️',
    description: product?.description || '',
    listingType: product?.listingType || 'fixed',
    price: product?.price ?? '',
    stock: product?.listingType === 'fixed' ? product?.stock ?? '' : 1,
    minIncrement: product?.auction?.minIncrement ?? 50,
    durationMinutes: 1440,
  })
  const [keep, setKeep] = useState(product?.images || [])
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews])

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const options = [...new Set([...SUGGESTED, ...categories])]
  const isAuction = form.listingType === 'auction'

  function pickFiles(e) {
    const picked = [...e.target.files]
    e.target.value = ''
    const next = [...files]
    for (const f of picked) {
      if (!OK_TYPES.includes(f.type)) return setError('Only JPG, PNG, WEBP or GIF images are allowed')
      if (f.size > 3 * 1024 * 1024) return setError(`${f.name} is larger than 3 MB`)
      next.push(f)
    }
    if (keep.length + next.length > MAX_IMAGES) return setError(`You can upload at most ${MAX_IMAGES} images`)
    setError('')
    setFiles(next)
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('Product name is required')
    if (!form.category.trim()) return setError('Category is required')
    const price = Number(form.price)
    if (form.price === '' || !Number.isFinite(price) || price < 1) return setError(`Enter a valid ${isAuction ? 'starting bid' : 'price'} (₹1 or more)`)
    if (!isAuction) {
      const stock = Number(form.stock)
      if (form.stock === '' || !Number.isInteger(stock) || stock < 0) return setError('Stock must be a whole number')
    } else if (!(Number(form.minIncrement) >= 1)) {
      return setError('Minimum bid increment must be at least ₹1')
    }

    const fd = new FormData()
    fd.append('name', form.name.trim())
    fd.append('category', form.category.trim())
    fd.append('emoji', form.emoji)
    fd.append('description', form.description)
    fd.append('listingType', form.listingType)
    fd.append('price', price)
    if (isAuction) {
      fd.append('minIncrement', form.minIncrement)
      if (!editing) fd.append('durationMinutes', form.durationMinutes)
    } else {
      fd.append('stock', form.stock)
    }
    if (editing) fd.append('keepImages', JSON.stringify(keep))
    files.forEach((f) => fd.append('images', f))

    setSaving(true)
    try {
      const d = editing
        ? await api(`/products/${product._id}`, { method: 'PUT', body: fd })
        : await api('/products', { method: 'POST', body: fd })
      onSaved(d.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={editing ? 'Edit listing' : 'Create a listing'} onClose={onClose} wide>
      <form onSubmit={submit} noValidate>
        {!editing && (
          <div className="segmented" role="tablist">
            <button type="button" className={!isAuction ? 'active' : ''} onClick={() => setForm({ ...form, listingType: 'fixed' })}>🏷️ Fixed price</button>
            <button type="button" className={isAuction ? 'active' : ''} onClick={() => setForm({ ...form, listingType: 'auction', stock: 1 })}>🔨 Auction</button>
          </div>
        )}
        {hasBids && <p className="banner banner-warn">This auction has bids, so price and increment can't be changed.</p>}

        <div className="form-grid">
          <label className="field span-2"><span>Product name *</span>
            <input name="name" value={form.name} onChange={change} maxLength={120} /></label>
          <label className="field"><span>Category *</span>
            <input name="category" list="cat-options" value={form.category} onChange={change} />
            <datalist id="cat-options">{options.map((c) => <option key={c} value={c} />)}</datalist></label>
          <label className="field"><span>Emoji (fallback icon)</span>
            <input name="emoji" value={form.emoji} onChange={change} maxLength={4} /></label>

          <label className="field"><span>{isAuction ? 'Starting bid (₹) *' : 'Price (₹) *'}</span>
            <input name="price" type="number" min="1" value={form.price} onChange={change} disabled={hasBids} /></label>
          {isAuction ? (
            <label className="field"><span>Minimum bid increment (₹)</span>
              <input name="minIncrement" type="number" min="1" value={form.minIncrement} onChange={change} disabled={hasBids} /></label>
          ) : (
            <label className="field"><span>Stock *</span>
              <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={change} /></label>
          )}
          {isAuction && !editing && (
            <label className="field span-2"><span>Auction duration</span>
              <select name="durationMinutes" value={form.durationMinutes} onChange={change}>
                {DURATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></label>
          )}
          <label className="field span-2"><span>Description</span>
            <textarea name="description" rows={3} maxLength={2000} value={form.description} onChange={change} /></label>

          <div className="field span-2">
            <span>Images (up to {MAX_IMAGES}, max 3 MB each)</span>
            <div className="thumbs">
              {keep.map((src) => (
                <div key={src} className="thumb">
                  <img src={imgUrl(src)} alt="" />
                  <button type="button" onClick={() => setKeep(keep.filter((k) => k !== src))} aria-label="Remove image">✕</button>
                </div>
              ))}
              {previews.map((src, i) => (
                <div key={src} className="thumb">
                  <img src={src} alt="" />
                  <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label="Remove image">✕</button>
                </div>
              ))}
              {keep.length + files.length < MAX_IMAGES && (
                <label className="thumb thumb-add">
                  <input type="file" accept={OK_TYPES.join(',')} multiple hidden onChange={pickFiles} />
                  <span>＋</span>
                  <small>Add</small>
                </label>
              )}
            </div>
          </div>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-accent" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : isAuction ? 'Start auction' : 'Publish listing'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
