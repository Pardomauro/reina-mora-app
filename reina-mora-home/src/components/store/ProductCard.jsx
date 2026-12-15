import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'
import { getMainImage, hasColors } from '../../utils/product'
import ColorSwatch from './ColorSwatch'
import Price, { DiscountBadge } from './Price'
import ProductImage from './ProductImage'

/** Tarjeta crema: imagen + nombre en serif + precio (DESIGN.MD "Release Card"). */
export default function ProductCard({ product }) {
  const soldOut = product.stock <= 0
  const href = `/producto/${product.slug}`

  return (
    <article className="group card flex flex-col p-s12">
      <Link to={href} tabIndex={-1} aria-hidden="true" className="relative block overflow-hidden rounded-[var(--radius-inner)]">
        <ProductImage
          src={getMainImage(product)}
          alt=""
          className={cn(
            'transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100',
            soldOut && 'opacity-60 grayscale-[30%]',
          )}
        />
        {/* Etiquetas sobre la imagen: si no entran lado a lado (mobile), se apilan en vez de superponerse */}
        {(soldOut || product.descuento) && (
          <div className="absolute inset-x-s6 top-s6 flex flex-wrap items-start justify-between gap-1 md:inset-x-s12 md:top-s12">
            {soldOut && (
              <span className="rounded-full bg-ink px-s6 py-0.5 text-[10px] font-medium uppercase tracking-label whitespace-nowrap text-cream md:px-s12 md:py-1 md:text-caption">
                Sin stock
              </span>
            )}
            {product.descuento && (
              <DiscountBadge percent={product.descuento} className="ml-auto px-s6! md:px-s12! md:py-1" />
            )}
          </div>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-s6 pt-s12 pb-s6 md:px-s6 md:pt-s18 md:pb-s12">
        <Link
          to={href}
          className="font-serif text-body-lg leading-snug break-words hyphens-auto decoration-1 underline-offset-4 hover:underline md:text-heading-sm"
        >
          {product.nombre}
        </Link>
        {hasColors(product) && (
          <p className="flex flex-wrap items-center gap-x-s6 gap-y-1 text-small text-muted">
            {product.colores.slice(0, 6).map((color) => (
              <ColorSwatch key={color.id} hex={color.hex} className="size-3" />
            ))}
            {product.colores.length} {product.colores.length === 1 ? 'color' : 'colores'}
          </p>
        )}
        <p className="mt-auto text-body">
          <Price
            price={product.precio}
            listPrice={product.precioLista}
            discount={product.descuento}
            showBadge={false}
            className="font-medium text-ink"
          />
        </p>
      </div>
    </article>
  )
}
