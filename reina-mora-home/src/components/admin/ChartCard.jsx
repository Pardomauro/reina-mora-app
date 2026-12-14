import { useState } from 'react'
import { cn } from '../../utils/cn'
import ErrorMessage from '../ui/ErrorMessage'

/**
 * Contenedor de gráfico con título, estado vacío/error y vista de tabla alternativa.
 * Al recargar mantiene el render anterior con opacidad (sin saltos de layout).
 */
export default function ChartCard({
  title,
  subtitle,
  legend,
  loading = false,
  error,
  onRetry,
  isEmpty = false,
  emptyText = 'Sin datos en este período.',
  table,
  actions,
  className,
  children,
}) {
  const [showTable, setShowTable] = useState(false)
  const firstLoad = loading && isEmpty

  return (
    <section className={cn('card flex min-w-0 flex-col gap-s18 p-s24', className)}>
      <header className="flex flex-wrap items-start justify-between gap-s12">
        <div>
          <h2 className="text-heading-sm">{title}</h2>
          {subtitle && <p className="text-small text-muted">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-s18 text-small">
          {actions}
          {table && !isEmpty && !error && (
            <button type="button" className="link" onClick={() => setShowTable((value) => !value)}>
              {showTable ? 'Ver gráfico' : 'Ver tabla'}
            </button>
          )}
        </div>
      </header>

      {error ? (
        <ErrorMessage error={error} onRetry={onRetry} />
      ) : firstLoad ? (
        <div className="h-48 animate-pulse rounded-[var(--radius-inner)] bg-bone" aria-label="Cargando" />
      ) : isEmpty ? (
        <p className="py-s36 text-center text-body text-muted">{emptyText}</p>
      ) : (
        <div className={cn('transition-opacity', loading && 'opacity-50')}>
          {!showTable && legend}
          {showTable ? table : children}
        </div>
      )}
    </section>
  )
}
