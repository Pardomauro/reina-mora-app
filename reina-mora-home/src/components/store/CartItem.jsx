import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import { CART_MAX_QTY } from '../../utils/constants'
import { formatCurrency } from '../../utils/format'
import { withColor } from '../../utils/product'
import ColorSwatch from './ColorSwatch'
import Price from './Price'
import ProductImage from './ProductImage'
import QuantitySelector from './QuantitySelector'

export default function CartItem({ item, onNavigate }) {
  const { updateItem, removeItem } = useCart()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)

  const run = async (action) => {
    setPending(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  const href = `/producto/${item.slug}`
  const max = Math.min(item.stockDisponible, CART_MAX_QTY)

  return (
    <li className="flex gap-s18 py-s18">
      <Link to={href} onClick={onNavigate} className="w-22 shrink-0" tabIndex={-1} aria-hidden="true">
        <ProductImage src={item.imagen} alt="" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-s6 text-body">
        <div className="flex items-start justify-between gap-s12">
          <Link to={href} onClick={onNavigate} className="font-serif text-body-lg leading-snug transition-colors hover:text-mist">
            {item.nombre}
          </Link>
          <span className="shrink-0 font-medium tabular-nums">{formatCurrency(item.subtotal)}</span>
        </div>
        {item.color && (
          <p className="flex items-center gap-s6 text-small">
            <ColorSwatch hex={item.color.hex} />
            Color: {item.color.nombre}
          </p>
        )}
        <p className="text-small text-muted">
          <Price price={item.precio} listPrice={item.precioLista} discount={item.descuento} suffix=" c/u" />
        </p>

        {!item.stockSuficiente && (
          <p className="text-small">
            —{' '}
            {item.stockDisponible > 0
              ? `Solo quedan ${item.stockDisponible} disponibles. Ajustá la cantidad.`
              : 'Se agotó. Quitalo para poder encargar.'}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-s12 pt-s6">
          <QuantitySelector
            value={item.cantidad}
            max={max}
            disabled={pending}
            onChange={(cantidad) => run(() => updateItem(item, cantidad))}
          />
          <button
            type="button"
            className="link text-small disabled:opacity-40"
            disabled={pending}
            onClick={() => run(() => removeItem(item))}
            aria-label={`Quitar ${withColor(item.nombre, item.color?.nombre)}`}
          >
            Quitar
          </button>
        </div>

        {error && (
          <p role="alert" className="text-small">
            — {error}
          </p>
        )}
      </div>
    </li>
  )
}
