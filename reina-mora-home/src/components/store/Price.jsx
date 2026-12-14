import { cn } from '../../utils/cn'
import { formatCurrency } from '../../utils/format'

/**
 * Precio a pagar y, si hay descuento, el de lista tachado y el porcentaje.
 * La API ya manda `precio` con el descuento aplicado (README backend 5 · Productos).
 *
 * @param {{price: number, listPrice?: number|null, discount?: number|null, showBadge?: boolean}} props
 * `className` va al precio final; `listClassName` al tachado.
 */
export default function Price({ price, listPrice, discount, showBadge = true, className, listClassName, suffix }) {
  const hasDiscount = Boolean(discount && listPrice)

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-s12 gap-y-1">
      <span className={cn('tabular-nums', className)}>
        {hasDiscount && <span className="sr-only">Precio con descuento: </span>}
        {formatCurrency(price)}
        {suffix}
      </span>
      {hasDiscount && (
        <>
          <s className={cn('text-small text-muted tabular-nums decoration-1', listClassName)}>
            <span className="sr-only">Antes: </span>
            {formatCurrency(listPrice)}
          </s>
          {showBadge && <DiscountBadge percent={discount} />}
        </>
      )}
    </span>
  )
}

/** Etiqueta "−20 %". */
export function DiscountBadge({ percent, className }) {
  return (
    <span
      className={cn(
        'inline-block rounded-full bg-ink px-s12 py-0.5 text-caption font-medium tracking-label whitespace-nowrap text-cream tabular-nums',
        className,
      )}
    >
      <span aria-hidden="true">−{percent} %</span>
      <span className="sr-only">{percent} % de descuento</span>
    </span>
  )
}
