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
        {soldOut && (
          <span className="absolute top-s12 left-s12 rounded-full bg-ink px-s12 py-1 text-caption font-medium uppercase tracking-label text-cream">
            Sin stock
          </span>
        )}
        {product.descuento && <DiscountBadge percent={product.descuento} className="absolute top-s12 right-s12 py-1" />}
      </Link>
      <div className="flex flex-1 flex-col gap-s6 px-s6 pt-s18 pb-s12">
        <Link
          to={href}
          className="font-serif text-body-lg leading-snug decoration-1 underline-offset-4 hover:underline md:text-heading-sm"
        >
          {product.nombre}
        </Link>
        {hasColors(product) && (
          <p className="flex items-center gap-s6 text-small text-muted">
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
