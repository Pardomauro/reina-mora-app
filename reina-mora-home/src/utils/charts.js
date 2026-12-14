import { formatCurrency, startOfMonthISO, toISODate } from './format'

/**
 * Colores de series (validados con el validador de dataviz sobre #ffffff, todos los pares:
 * CVD ΔE ≥ 8, visión normal ≥ 15, contraste ≥ 3:1).
 * El color sigue a la entidad: "pérdidas" es terracota en todos los gráficos.
 */
export const SERIES = {
  ventas: { label: 'Ventas', color: '#2f6fae' },
  ganancia: { label: 'Ganancia', color: '#2a9d8f' },
  perdidas: { label: 'Pérdidas', color: '#c0651f' },
}

// Tinta del gráfico (tokens del sistema: los gráficos se dibujan sobre tarjetas blancas)
export const CHART_INK = {
  text: '#323232',
  muted: '#5e5650',
  grid: '#ebe8dc',
  surface: '#ffffff',
}

/** Eje Y compacto: 0 · 2.500 · 10 mil · 1,5 M */
export function formatAxisMoney(value) {
  if (Math.abs(value) < 10_000) return `$${value.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`
  return `$${new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`
}

export { formatCurrency }

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** Etiqueta de un período de /evolucion: "05/12" · "sem. 01/12" · "dic 26" */
export function formatPeriodLabel(periodo, agrupacion, { long = false } = {}) {
  if (agrupacion === 'mes') {
    const [year, month] = periodo.split('-')
    return long ? `${MONTHS[Number(month) - 1]} ${year}` : `${MONTHS[Number(month) - 1]} ${year.slice(2)}`
  }
  const [year, month, day] = periodo.split('-')
  const short = `${day}/${month}`
  if (agrupacion === 'semana') return long ? `Semana del ${short}/${year}` : `sem. ${short}`
  return long ? `${short}/${year}` : short
}

/** "2026-12-01" → "1 dic 2026" */
export function formatRangeDate(iso) {
  const [year, month, day] = iso.split('-')
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`
}

/** Días del rango, ambos extremos incluidos. */
export function daysBetween(desde, hasta) {
  return Math.round((new Date(`${hasta}T00:00:00Z`) - new Date(`${desde}T00:00:00Z`)) / 86_400_000) + 1
}

/** Agrupación sugerida según el largo del rango. */
export function autoGrouping(desde, hasta) {
  const days = daysBetween(desde, hasta)
  if (days <= 45) return 'dia'
  if (days <= 200) return 'semana'
  return 'mes'
}

// ─── Períodos rápidos ───────────────────────────────────────

function shiftMonth(isoMonthStart, delta) {
  const [year, month] = isoMonthStart.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + delta, 1))
  return date.toISOString().slice(0, 10)
}

function lastDayOfMonth(isoMonthStart) {
  const next = shiftMonth(isoMonthStart, 1)
  const date = new Date(`${next}T00:00:00Z`)
  date.setUTCDate(0)
  return date.toISOString().slice(0, 10)
}

export const PERIOD_PRESETS = [
  { value: 'mes', label: 'Este mes', range: () => ({ desde: startOfMonthISO(), hasta: toISODate() }) },
  {
    value: 'mes-anterior',
    label: 'Mes anterior',
    range: () => {
      const start = shiftMonth(startOfMonthISO(), -1)
      return { desde: start, hasta: lastDayOfMonth(start) }
    },
  },
  { value: '3-meses', label: 'Últimos 3 meses', range: () => ({ desde: shiftMonth(startOfMonthISO(), -2), hasta: toISODate() }) },
  { value: 'anio', label: 'Este año', range: () => ({ desde: `${toISODate().slice(0, 4)}-01-01`, hasta: toISODate() }) },
]

/** Preset que coincide con un rango, o null si es personalizado. */
export function matchPreset(desde, hasta) {
  return PERIOD_PRESETS.find((preset) => {
    const range = preset.range()
    return range.desde === desde && range.hasta === hasta
  })?.value ?? null
}
