/**
 * Barras horizontales de una sola serie (un color para todas las barras).
 * rows: [{ key, label, value, valueLabel, tooltip }]
 * Barra ≤ 24px, extremo de datos redondeado 4px, recto en la base; el valor va en la punta.
 */
export default function RankingBars({ rows, color, label }) {
  const max = Math.max(0, ...rows.map((row) => row.value))

  return (
    <ol aria-label={label} className="flex flex-col gap-s12">
      {rows.map((row) => {
        const width = max > 0 ? (row.value / max) * 80 : 0 // 80 %: deja aire para la etiqueta de la punta
        return (
          <li
            key={row.key}
            title={row.tooltip}
            className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-s12 text-body sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]"
          >
            <span className="truncate">{row.label}</span>
            <span className="flex min-w-0 items-center gap-s6">
              <span
                aria-hidden="true"
                className="h-3 shrink-0 rounded-r-[4px]"
                style={{ width: `${width}%`, minWidth: row.value > 0 ? 2 : 0, background: color }}
              />
              <span className="shrink-0 text-small tabular-nums">{row.valueLabel}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
