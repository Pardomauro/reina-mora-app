const BUSINESS_TZ = 'America/Argentina/Buenos_Aires'

/**
 * Formatea un monto en pesos: 15000.5 → "$15.000,50", 2000 → "$2.000".
 * Muestra decimales solo cuando el monto los tiene.
 */
export function formatCurrency(value) {
  const amount = Number(value) || 0
  const cents = Math.round(Math.abs(amount) * 100)
  const hasDecimals = cents % 100 !== 0
  const formatted = (cents / 100).toLocaleString('es-AR', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })
  return `${amount < 0 ? '-' : ''}$${formatted}`
}

/** Fecha ISO de la API → "11/12/2026" (o con hora: "11/12/2026 16:30"). */
export function formatDate(iso, { withTime = false } = {}) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('es-AR', {
    timeZone: BUSINESS_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit', hour12: false }),
  })
}

/**
 * Día sin hora de la API ("2026-12-31") → "31/12/2026".
 * No usa `new Date`: "2026-12-31" se leería como medianoche UTC y en Argentina daría el 30.
 */
export function formatDay(day) {
  if (!day) return '—'
  const [year, month, date] = String(day).slice(0, 10).split('-')
  return year && month && date ? `${date}/${month}/${year}` : '—'
}

/** Variación porcentual de la API (puede ser null) → "+12,5 %" / "—". */
export function formatPercent(value) {
  if (value === null || value === undefined) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${Number(value).toLocaleString('es-AR', { maximumFractionDigits: 1 })} %`
}

/** Date → "YYYY-MM-DD" en la zona horaria del negocio (para filtros desde/hasta). */
export function toISODate(date = new Date()) {
  // en-CA da el formato YYYY-MM-DD
  return date.toLocaleDateString('en-CA', { timeZone: BUSINESS_TZ })
}

/**
 * Fecha de un <input type="date"> → valor para los campos `fecha` de la API.
 * La API hace `new Date(fecha)`: "2026-12-10" sería medianoche UTC (= día anterior en Argentina).
 * Por eso: hoy → ahora; otro día → mediodía de Argentina, con zona explícita.
 */
export function dateInputToApi(dateText) {
  if (!dateText) return undefined
  if (dateText === toISODate()) return new Date().toISOString()
  return `${dateText}T12:00:00-03:00`
}

/** Primer día del mes actual en "YYYY-MM-DD". */
export function startOfMonthISO(date = new Date()) {
  return `${toISODate(date).slice(0, 8)}01`
}
