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
      {/* En mobile el nombre se achica y puede pasar a dos líneas; la flecha nunca se sale de la tarjeta */}
      <div className="flex items-center justify-between gap-s6 pt-s12 pb-0.5 md:gap-s12 md:px-s6 md:pt-s18 md:pb-s6">
        <span className="min-w-0 flex-1 font-serif text-body-lg leading-snug break-words hyphens-auto md:text-heading-sm">
          {category.nombre}
        </span>
        <Link
          to={href}
          aria-label={`Ver productos de ${category.nombre}`}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-ink text-small transition-colors group-hover:bg-ink group-hover:text-cream md:size-9 md:text-body-lg"
        >
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  )
}
