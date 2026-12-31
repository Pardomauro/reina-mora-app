import { cn } from '../../utils/cn'
import { formatCurrency } from '../../utils/format'

/**
 * Elección de la forma de entrega: tarjetas con radio nativo (teclado y lector de pantalla
 * funcionan como un grupo de radios común).
 * `options`: [{ metodo, nombre, detalle, costo }] de GET /envios.
 */
export default function ShippingOptions({ options = [], value, onChange, error, name = 'metodoEnvio' }) {
  const errorId = `${name}-error`

  return (
    <fieldset className="flex flex-col gap-s12" aria-describedby={error ? errorId : undefined}>
      <legend className="eyebrow mb-s6">
        Forma de entrega<span aria-hidden="true"> *</span>
      </legend>

      <div className="grid grid-cols-1 gap-s12 sm:grid-cols-2">
        {options.map((option) => {
          const checked = value === option.metodo
          return (
            <label
              key={option.metodo}
              className={cn(
                'flex cursor-pointer items-start gap-s12 rounded-[var(--radius-control)] border bg-cream p-s18 transition-colors',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink',
                checked ? 'border-ink ring-1 ring-ink' : error ? 'border-ink' : 'border-line hover:border-mist',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.metodo}
                checked={checked}
                onChange={() => onChange(option.metodo)}
                className="mt-1 size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-ink bg-cream transition-shadow outline-none checked:bg-ink checked:shadow-[inset_0_0_0_3px_var(--color-cream)]"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-baseline justify-between gap-x-s12">
                  <span className="font-medium">{option.nombre}</span>
                  <span className="text-body tabular-nums">
                    {option.costo > 0 ? formatCurrency(option.costo) : 'Sin costo'}
                  </span>
                </span>
                <span className="text-small text-muted">{option.detalle}</span>
              </span>
            </label>
          )
        })}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-small">
          — {error}
        </p>
      )}
    </fieldset>
  )
}
