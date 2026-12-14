import { useState } from 'react'
import { useCart } from '../../hooks/useCart'
import { cn } from '../../utils/cn'
import TextButton from '../ui/TextButton'

/** Agrega al carrito y abre el panel. Muestra el error de la API si falla (ej. sin stock). */
export default function AddToCartButton({ product, quantity = 1, className }) {
  const { addItem, open } = useCart()
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState(null)
  const soldOut = product.stock <= 0

  const handleClick = async () => {
    setAdding(true)
    setError(null)
    try {
      await addItem(product.id, quantity)
      open()
    } catch (err) {
      setError(err.message)
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className={cn('flex flex-col items-stretch gap-s12', className)}>
      <TextButton
        variant="solid"
        className="w-full py-[17px]"
        onClick={handleClick}
        loading={adding}
        loadingText="Agregando…"
        disabled={soldOut}
      >
        {soldOut ? 'Sin stock' : 'Agregar al carrito'}
      </TextButton>
      {error && (
        <p role="alert" className="text-small">
          — {error}
        </p>
      )}
    </div>
  )
}
