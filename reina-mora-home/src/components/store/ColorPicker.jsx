import { useId } from 'react'
import { cn } from '../../utils/cn'
import ColorSwatch from './ColorSwatch'

/**
 * Elección de color en la ficha del producto (grupo de radios nativos, accesible con teclado).
 * Los colores sin stock se ven tachados con "(sin stock)" y no se pueden elegir.
 */
export default function ColorPicker({ colors, value, onChange, error }) {
  const name = useId()
  const selected = colors.find((color) => color.id === value)

  return (
    <fieldset className="flex flex-col gap-s12" aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="eyebrow mb-s12 flex gap-s6">
        Color
        {selected && <span className="normal-case tracking-normal text-ink">· {selected.nombre}</span>}
      </legend>

      <div className="flex flex-wrap gap-s6">
        {colors.map((color) => {
          const soldOut = color.stock <= 0
          const checked = color.id === value
          return (
            <label
              key={color.id}
              className={cn(
                'relative inline-flex items-center gap-s6 rounded-[var(--radius-control)] border px-s12 py-[7px] text-body transition-colors',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink',
                soldOut
                  ? 'cursor-not-allowed border-line/70 text-muted'
                  : checked
                    ? 'cursor-pointer border-ink bg-ink text-cream'
                    : 'cursor-pointer border-line bg-cream hover:border-ink',
              )}
            >
              <input
                type="radio"
                name={name}
                value={color.id}
                checked={checked}
                disabled={soldOut}
                onChange={() => onChange(color.id)}
                className="sr-only"
              />
              <ColorSwatch hex={color.hex} className={cn(checked && 'border-cream', soldOut && 'opacity-50')} />
              <span className={cn(soldOut && 'line-through')}>{color.nombre}</span>
              {soldOut && <span className="text-small">(sin stock)</span>}
            </label>
          )
        })}
      </div>

      {error && (
        <p id={`${name}-error`} role="alert" className="text-small">
          — {error}
        </p>
      )}
    </fieldset>
  )
}
