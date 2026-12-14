import { PERIOD_PRESETS, matchPreset } from '../../utils/charts'
import { cn } from '../../utils/cn'
import { toISODate } from '../../utils/format'
import Input from '../ui/Input'

/** Fila única de filtros de período que gobierna todo el resumen. */
export default function PeriodFilter({ desde, hasta, onChange }) {
  const active = matchPreset(desde, hasta)
  const today = toISODate()

  return (
    <div className="flex flex-wrap items-end gap-x-s36 gap-y-s18">
      <nav aria-label="Período" className="flex flex-wrap gap-x-s24 gap-y-s6 pb-1.5 text-body">
        {PERIOD_PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => onChange(preset.range())}
            aria-pressed={active === preset.value}
            className={cn(
              'cursor-pointer transition-colors hover:text-mist',
              active === preset.value ? 'underline decoration-1 underline-offset-4' : 'text-muted',
            )}
          >
            {preset.label}
          </button>
        ))}
      </nav>
      <div className="grid grid-cols-2 gap-s18">
        <Input
          label="Desde"
          type="date"
          value={desde}
          max={hasta}
          onChange={(event) => event.target.value && onChange({ desde: event.target.value, hasta })}
        />
        <Input
          label="Hasta"
          type="date"
          value={hasta}
          min={desde}
          max={today}
          onChange={(event) => event.target.value && onChange({ desde, hasta: event.target.value })}
        />
      </div>
    </div>
  )
}
