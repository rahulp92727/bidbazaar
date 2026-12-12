import { useState } from 'react'
import { imgUrl } from '../api.js'

/** Product picture with a graceful emoji fallback if there is no image / it fails. */
export default function ProductImage({ src, emoji = '🛍️', alt = '', className = '' }) {
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    return <img className={`pimg ${className}`} src={imgUrl(src)} alt={alt} loading="lazy" onError={() => setBroken(true)} />
  }
  return (
    <div className={`pimg pimg-fallback ${className}`} aria-label={alt}>
      <span>{emoji}</span>
    </div>
  )
}
