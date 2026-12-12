import { useState } from 'react'

/** Shows the product image when available, else the emoji icon on a gradient. */
export default function ProductMedia({ product, size = 'card' }) {
  const [broken, setBroken] = useState(false)
  return (
    <div className={`media media-${size}`}>
      {product.imageUrl && !broken ? (
        <img src={product.imageUrl} alt={product.name} onError={() => setBroken(true)} />
      ) : (
        <span className="media-icon">{product.icon || '🛍️'}</span>
      )}
    </div>
  )
}
