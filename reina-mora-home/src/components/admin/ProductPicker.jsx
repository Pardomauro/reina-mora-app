import { useState } from 'react'
import { useDebounce } from '../../hooks/useDebounce'
import { useFetch } from '../../hooks/useFetch'
import { adminProductsService } from '../../services/adminProductsService'
import { cn } from '../../utils/cn'
import { formatCurrency } from '../../utils/format'
import { getMainImage } from '../../utils/product'
import ProductImage from '../store/ProductImage'
import Input from '../ui/Input'

/**
 * Buscador de productos activos para elegir uno (venta manual, pérdidas).
 * `excludeIds`: ya elegidos. `requireStock`: deshabilita los que tienen stock 0.
 * Los productos con colores traen `colores`: el color se elige después, en quien lo usa.
 */
export default function ProductPicker({ onSelect, excludeIds = [], requireStock = false, label = 'Buscar producto', error }) {
  const [text, setText] = useState('')
  const query = useDebounce(text.trim(), 300)

  const { data, loading } = useFetch(
    ({ signal }) =>
      query ? adminProductsService.list({ buscar: query, activo: true, limit: 8, orden: 'nombre' }, { signal }) : Promise.resolve(null),
    [query],
  )

  const results = (data?.data ?? []).filter((product) => !excludeIds.includes(product.id))
  const showResults = Boolean(query)

  const pick = (product) => {
    onSelect(product)
    setText('')
  }

  return (
    <div className="relative">
      <Input
        type="search"
        label={label}
        placeholder="Escribí el nombre…"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={error}
      />

      {showResults && (
        <ul className="absolute inset-x-0 top-full z-20 mt-s6 max-h-80 overflow-y-auto rounded-[var(--radius-control)] border border-ink bg-cream p-1">
          {loading && results.length === 0 ? (
            <li className="px-s12 py-s12 text-small text-muted">Buscando…</li>
          ) : results.length === 0 ? (
            <li className="px-s12 py-s12 text-small text-muted">No hay productos activos con ese nombre.</li>
          ) : (
            results.map((product) => {
              const disabled = requireStock && product.stock <= 0
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => pick(product)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-s12 rounded-[8px] px-s12 py-s6 text-left text-body hover:bg-paper',
                      'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
                    )}
                  >
                    <span className="w-8 shrink-0">
                      <ProductImage src={getMainImage(product)} alt="" />
                    </span>
                    <span className="flex-1">
                      {product.nombre}
                      {product.colores?.length > 0 && (
                        <span className="ml-s6 text-small text-muted">· {product.colores.length} colores</span>
                      )}
                    </span>
                    <span className="text-small text-muted tabular-nums">
                      {product.descuentoVigente && <span className="mr-s6">−{product.descuento} %</span>}
                      {formatCurrency(product.precioFinal ?? product.precio)}
                    </span>
                    <span className="w-20 text-right text-small text-muted">
                      {product.stock <= 0 ? 'sin stock' : `stock ${product.stock}`}
                    </span>
                  </button>
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}
