import { cn } from '../../utils/cn'

/** Selector "−  2  +" dentro de una caja con borde fino. */
export default function QuantitySelector({ value, min = 1, max = 99, onChange, disabled = false, className }) {
  const buttonClass =
    'inline-flex size-9 cursor-pointer items-center justify-center rounded-[10px] transition-colors hover:bg-ink hover:text-cream disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink'

  return (
    <div
      className={cn(
        'inline-flex items-center gap-s6 rounded-[var(--radius-control)] border border-line bg-cream p-0.5 text-body-lg',
        className,
      )}
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Restar uno"
      >
        −
      </button>
      <span className="min-w-6 text-center tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Sumar uno"
      >
        +
      </button>
    </div>
  )
}
