import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

/**
 * Lista de categorías como links de texto.
 * `getHref(slug | null)` arma la URL (null = todas).
 */
export default function CategoryNav({ categories = [], active, getHref, className }) {
  const items = [{ slug: null, nombre: 'Todos' }, ...categories]

  return (
    <nav aria-label="Categorías" className={cn('flex flex-wrap gap-s6 text-small', className)}>
      {items.map((category) => {
        const isActive = (category.slug ?? null) === (active ?? null)
        return (
          <Link
            key={category.slug ?? 'todas'}
            to={getHref(category.slug)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'rounded-full border px-s18 py-[7px] font-medium transition-colors',
              isActive
                ? 'border-ink bg-ink text-cream'
                : 'border-line bg-cream/60 text-ink hover:border-ink hover:bg-cream',
            )}
          >
            {category.nombre}
          </Link>
        )
      })}
    </nav>
  )
}
