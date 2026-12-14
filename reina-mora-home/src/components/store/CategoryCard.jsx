import { Link } from 'react-router-dom'
import ProductImage from './ProductImage'

export default function CategoryCard({ category }) {
  const href = `/tienda?categoria=${encodeURIComponent(category.slug)}`

  return (
    <article className="group card flex flex-col p-s12">
      <Link to={href} tabIndex={-1} aria-hidden="true" className="block overflow-hidden rounded-[var(--radius-inner)]">
        <ProductImage
          src={category.imagenUrl}
          alt=""
          aspect="aspect-[4/5]"
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
        />
      </Link>
      <div className="flex items-center justify-between gap-s12 px-s6 pt-s18 pb-s6">
        <span className="font-serif text-heading-sm">{category.nombre}</span>
        <Link
          to={href}
          aria-label={`Ver productos de ${category.nombre}`}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-ink transition-colors group-hover:bg-ink group-hover:text-cream"
        >
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  )
}
