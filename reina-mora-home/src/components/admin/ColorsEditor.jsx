import { COLOR_MAX, COLOR_NAME_MAX } from '../../utils/constants'
import { newColorRow } from '../../utils/product'
import Input from '../ui/Input'
import TextButton from '../ui/TextButton'

/**
 * Lista de colores con su stock (todos al mismo precio del producto).
 * `errors`: por `key` de fila, más `_list` para errores generales.
 */
export default function ColorsEditor({ colors, onChange, errors = {} }) {
  const update = (key, field, value) =>
    onChange(colors.map((color) => (color.key === key ? { ...color, [field]: value } : color)))
  const remove = (key) => onChange(colors.filter((color) => color.key !== key))
  const add = () => onChange([...colors, newColorRow()])

  return (
    <div className="flex flex-col gap-s12">
      {colors.length > 0 && (
        <ul className="flex flex-col divide-y divide-line-soft rounded-[var(--radius-control)] border border-line bg-cream px-s18">
          {colors.map((color, index) => {
            const label = color.nombre.trim() || `color ${index + 1}`
            return (
              <li key={color.key} className="flex flex-col gap-s6 py-s12">
                <div className="grid grid-cols-[minmax(0,1fr)_96px] items-end gap-s12 sm:grid-cols-[minmax(0,1fr)_auto_110px_auto]">
                  <Input
                    label="Color"
                    value={color.nombre}
                    maxLength={COLOR_NAME_MAX}
                    placeholder="Ej. Rojo"
                    onChange={(event) => update(color.key, 'nombre', event.target.value)}
                    aria-invalid={errors[color.key] ? true : undefined}
                  />
                  <Input
                    label="Stock"
                    inputMode="numeric"
                    value={color.stock}
                    onChange={(event) => update(color.key, 'stock', event.target.value)}
                    aria-invalid={errors[color.key] ? true : undefined}
                    className="sm:order-3"
                  />
                  <SwatchInput
                    hex={color.hex}
                    label={label}
                    onChange={(hex) => update(color.key, 'hex', hex)}
                    className="sm:order-2"
                  />
                  <TextButton className="justify-self-end pb-[11px] text-muted sm:order-4" onClick={() => remove(color.key)} aria-label={`Quitar ${label}`}>
                    Quitar
                  </TextButton>
                </div>
                {errors[color.key] && (
                  <p role="alert" className="text-small">
                    — {errors[color.key]}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {errors._list && (
        <p role="alert" className="text-small">
          — {errors._list}
        </p>
      )}

      <div>
        <TextButton onClick={add} disabled={colors.length >= COLOR_MAX}>
          + Agregar color
        </TextButton>
      </div>
    </div>
  )
}

/** Muestra opcional (#RRGGBB) con el selector nativo del navegador. */
function SwatchInput({ hex, label, onChange, className }) {
  return (
    <div className={`flex flex-col gap-s6 ${className ?? ''}`}>
      <span className="eyebrow">Muestra</span>
      <div className="flex h-[46px] items-center gap-s6">
        <input
          type="color"
          value={hex || '#ffffff'}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          aria-label={`Muestra de ${label}`}
          className={`size-9 cursor-pointer rounded-[8px] border border-line bg-cream p-0.5 ${hex ? '' : 'opacity-40'}`}
        />
        {hex ? (
          <button type="button" className="link text-small text-muted" onClick={() => onChange('')} aria-label={`Quitar muestra de ${label}`}>
            ×
          </button>
        ) : (
          <span className="text-caption text-muted">Opcional</span>
        )}
      </div>
    </div>
  )
}
