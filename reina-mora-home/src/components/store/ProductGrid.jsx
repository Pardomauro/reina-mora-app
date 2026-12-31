import { cn } from '../../utils/cn'
import ProductCard from './ProductCard'

const GRID = 'grid grid-cols-2 gap-s12 px-s18 md:gap-s24 md:px-s30 lg:grid-cols-3'

/** Tarjeta vacía animada mientras cargan los productos. */
export function ProductCardSkeleton({ className }) {
  return (
    <div className={cn('card w-full p-s12', className)} aria-hidden="true">
      <div className="aspect-[3/4] animate-pulse rounded-[var(--radius-inner)] bg-bone" />
      <div className="mx-s6 mt-s18 h-4 w-2/3 animate-pulse rounded-full bg-bone" />
      <div className="mx-s6 mt-s12 mb-s12 h-3 w-1/3 animate-pulse rounded-full bg-bone" />
    </div>
  )
}

/** Grilla de tarjetas: 2 columnas en mobile, 3 en desktop. */
export default function ProductGrid({ products, loading = false, skeletonCount = 6, className }) {
  if (loading && !products?.length) {
    return (
      <div className={cn(GRID, className)} aria-hidden="true">
        {Array.from({ length: skeletonCount }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    )
  }

  return (
    <div className={cn(GRID, loading && 'opacity-60 transition-opacity', className)}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
