import { useState } from 'react'
import { api } from '../api.js'

const SUGGESTED = ['Accessories', 'Electronics', 'Stationery', 'Books', 'Apparel', 'Home & Hostel']

/** Modal used to add a new product or edit an existing one. */
export default function ProductForm({ product, categories = [], onClose, onSaved }) {
  const editing = !!product
  const [form, setForm] = useState({
    name: product?.name || '',
    category: product?.category || '',
    price: product?.price ?? '',
    stock: product?.stock ?? '',
    icon: product?.icon || '🛍️',
    imageUrl: product?.imageUrl || '',
    description: product?.description || '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const options = [...new Set([...SUGGESTED, ...categories])]

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) return setError('Product name is required')
    if (!form.category.trim()) return setError('Category is required')
    const price = Number(form.price)
    if (form.price === '' || !Number.isFinite(price) || price < 0) return setError('Enter a valid price')
    const stock = Number(form.stock)
    if (form.stock === '' || !Number.isInteger(stock) || stock < 0) return setError('Stock must be a whole number')
    if (form.imageUrl && !/^https?:\/\//i.test(form.imageUrl)) return setError('Image URL must start with http:// or https://')

    setSaving(true)
    try {
      const body = { ...form, price, stock }
      const data = editing
        ? await api(`/products/${product._id}`, { method: 'PUT', body })
        : await api('/products', { method: 'POST', body })
      onSaved(data.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} noValidate>
        <h2>{editing ? 'Edit Product' : 'Add New Product'}</h2>
        <div className="form-grid">
          <label className="field span-2">
            <span>Product name *</span>
            <input name="name" value={form.name} onChange={change} maxLength={120} />
          </label>
          <label className="field">
            <span>Category *</span>
            <input name="category" list="category-options" value={form.category} onChange={change} />
            <datalist id="category-options">
              {options.map((c) => <option key={c} value={c} />)}
            </datalist>
          </label>
          <label className="field">
            <span>Icon (emoji)</span>
            <input name="icon" value={form.icon} onChange={change} maxLength={4} />
          </label>
          <label className="field">
            <span>Price (₹) *</span>
            <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={change} />
          </label>
          <label className="field">
            <span>Stock *</span>
            <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={change} />
          </label>
          <label className="field span-2">
            <span>Image URL (optional)</span>
            <input name="imageUrl" value={form.imageUrl} onChange={change} placeholder="https://…" />
          </label>
          <label className="field span-2">
            <span>Description</span>
            <textarea name="description" rows={3} maxLength={1000} value={form.description} onChange={change} />
          </label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Product'}
          </button>
        </div>
      </form>
    </div>
  )
}
