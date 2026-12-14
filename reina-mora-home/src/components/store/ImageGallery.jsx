import { useState } from 'react'
import { cn } from '../../utils/cn'
import ProductImage from './ProductImage'

/** Imagen principal + miniaturas. `images` ya ordenadas por `orden`. */
export default function ImageGallery({ images = [], alt }) {
  const [index, setIndex] = useState(0)
  const current = images[index] ?? images[0]

  return (
    <div className="card flex flex-col gap-s12 p-s12">
      <ProductImage src={current?.url} alt={alt} loading="eager" />

      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-s12">
          {images.map((image, i) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Ver imagen ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className={cn(
                'cursor-pointer rounded-[calc(var(--radius-inner)+3px)] p-0.5 ring-1 transition-all',
                i === index ? 'ring-ink' : 'opacity-60 ring-transparent hover:opacity-100',
              )}
            >
              <ProductImage src={image.url} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
