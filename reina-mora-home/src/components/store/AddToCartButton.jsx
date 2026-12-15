import { useState } from 'react'
import { useCart } from '../../hooks/useCart'
import { cn } from '../../utils/cn'
import { hasColors } from '../../utils/product'
import TextButton from '../ui/TextButton'

/**
 * Agrega al carrito y abre el panel. Muestra el error de la API si falla (ej. sin stock).
 * Si el producto se vende por color, queda deshabilitado hasta que se elige uno (`color`).
 */
export default function AddToCartButton({ product, quantity = 1, color = null, className }) {
  const { addItem, open } = useCart()
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState(null)
  const soldOut = product.stock <= 0
  const needsColor = hasColors(product) && !color

  const handleClick = async () => {
    setAdding(true)
    setError(null)
    try {
      await addItem(product.id, quantity, color?.id ?? null)
      open()
    } catch (err) {
      setError(err.message)
    } finally {
      setAdding(false)
    }
  }

  let label = 'Agregar al carrito'
  if (soldOut) label = 'Sin stock'
  else if (needsColor) label = 'Elegí un color'

  return (
    <div className={cn('flex flex-col items-stretch gap-s12', className)}>
      <TextButton
        variant="solid"
        className="w-full py-[17px]"
        onClick={handleClick}
        loading={adding}
        loadingText="Agregando…"
        disabled={soldOut || needsColor}
      >
        {label}
      </TextButton>
      {error && (
        <p role="alert" className="text-small">
          — {error}
        </p>
      )}
    </div>
  )
}
