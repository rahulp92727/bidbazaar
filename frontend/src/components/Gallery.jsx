import { useState } from 'react'
import ProductImage from './ProductImage.jsx'

/** Main image + clickable thumbnails (multiple product images). */
export default function Gallery({ images = [], emoji, name }) {
  const [idx, setIdx] = useState(0)
  const list = images.length ? images : ['']
  return (
    <div className="gallery">
      <div className="gallery-main">
        <ProductImage src={list[idx]} emoji={emoji} alt={name} />
      </div>
      {list.length > 1 && (
        <div className="gallery-thumbs">
          {list.map((src, i) => (
            <button key={src + i} type="button" className={i === idx ? 'active' : ''} onClick={() => setIdx(i)} aria-label={`Image ${i + 1}`}>
              <ProductImage src={src} emoji={emoji} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
