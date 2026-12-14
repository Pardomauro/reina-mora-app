import { cn } from '../../utils/cn'
import { formatPercent } from '../../utils/format'

/**
 * Tile de KPI: etiqueta · valor · variación vs período anterior.
 * Sin color (el sistema es monocromo): la dirección se lee con ↑ / ↓.
 * `hero`: el número principal del tablero (uno solo por vista).
 */
export default function StatCard({ label, value, delta, hint, hero = false, className }) {
  const hasDelta = delta !== undefined
  const arrow = delta > 0 ? '↑' : delta < 0 ? '↓' : ''

  return (
    <div className={cn('flex flex-col gap-s6 rounded-[var(--radius-card)] p-s24', hero ? 'bg-ink text-cream' : 'border border-line/70 bg-cream', className)}>
      <span className={cn('eyebrow', hero && 'text-cream/70')}>{label}</span>
      <span className={cn('font-serif tabular-nums', hero ? 'text-[clamp(40px,4.5vw,56px)] leading-none' : 'text-[clamp(22px,2vw,30px)] leading-tight')}>
        {value}
      </span>
      {hasDelta && (
        <span className={cn('mt-auto pt-s6 text-small', hero ? 'text-cream/70' : 'text-muted')}>
          {delta === null ? '— sin datos del período anterior' : `${arrow} ${formatPercent(delta)} vs. período anterior`}
        </span>
      )}
      {hint && <span className={cn('text-small', hero ? 'text-cream/70' : 'text-muted')}>{hint}</span>}
    </div>
  )
}
