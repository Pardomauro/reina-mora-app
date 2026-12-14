import { Fragment } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART_INK, SERIES, formatAxisMoney, formatPeriodLabel } from '../../../utils/charts'
import { formatCurrency } from '../../../utils/format'

const AXIS_TICK = { fill: CHART_INK.muted, fontSize: 11 }

/** Leyenda: clave de línea + nombre (el texto nunca lleva el color de la serie). */
export function EvolutionLegend() {
  return (
    <ul className="mb-s12 flex flex-wrap gap-x-s18 gap-y-s6 text-small">
      {Object.entries(SERIES).map(([key, series]) => (
        <li key={key} className="flex items-center gap-s6">
          <span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: series.color }} />
          {series.label}
        </li>
      ))}
    </ul>
  )
}

function EvolutionTooltip({ active, payload, agrupacion }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload

  return (
    <div className="rounded-[var(--radius-control)] border border-ink bg-cream px-s12 py-s6 text-small">
      <p className="mb-s6">{formatPeriodLabel(row.periodo, agrupacion, { long: true })}</p>
      <dl className="grid grid-cols-[auto_auto] gap-x-s18 gap-y-0.5">
        {Object.entries(SERIES).map(([key, series]) => (
          <Fragment key={key}>
            <dt className="flex items-center gap-s6">
              <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ background: series.color }} />
              {series.label}
            </dt>
            <dd className="text-right tabular-nums">{formatCurrency(row[key])}</dd>
          </Fragment>
        ))}
        <dt className="mt-0.5 border-t border-bone pt-0.5 text-muted">Resultado neto</dt>
        <dd className="mt-0.5 border-t border-bone pt-0.5 text-right tabular-nums">{formatCurrency(row.resultadoNeto)}</dd>
        <dt className="text-muted">Cantidad de ventas</dt>
        <dd className="text-right tabular-nums">{row.cantidadVentas}</dd>
      </dl>
    </div>
  )
}

/** Ventas, ganancia y pérdidas en el tiempo (un solo eje: todo en pesos). */
export default function EvolutionChart({ serie, agrupacion }) {
  const data = serie.map((point) => ({ ...point, label: formatPeriodLabel(point.periodo, agrupacion) }))
  const single = data.length === 1

  return (
    <div className="h-72 w-full" role="img" aria-label="Evolución de ventas, ganancia y pérdidas">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART_INK.grid} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: CHART_INK.grid }}
            tick={AXIS_TICK}
            minTickGap={18}
            tickMargin={8}
          />
          <YAxis tickFormatter={formatAxisMoney} tickLine={false} axisLine={false} tick={AXIS_TICK} width={64} />
          <Tooltip
            content={<EvolutionTooltip agrupacion={agrupacion} />}
            cursor={{ stroke: CHART_INK.muted, strokeWidth: 1 }}
            isAnimationActive={false}
          />
          {Object.entries(SERIES).map(([key, series]) => (
            <Line
              key={key}
              type="linear"
              dataKey={key}
              name={series.label}
              stroke={series.color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={single ? { r: 4, fill: series.color, stroke: CHART_INK.surface, strokeWidth: 2 } : false}
              activeDot={{ r: 4, fill: series.color, stroke: CHART_INK.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
