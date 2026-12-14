// Helpers de formularios del panel

const MONEY_MAX = 99_999_999.99 // límite de Decimal(10,2) en la API

/**
 * Convierte el texto de un campo de dinero a número.
 * Acepta "15000.5", "15000,50" y "15.000,50". Devuelve NaN si no es válido.
 */
export function parseMoney(text) {
  const raw = String(text ?? '').trim().replace(/\s|\$/g, '')
  if (!raw) return NaN
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN
  const value = Number(normalized)
  return value <= MONEY_MAX ? value : NaN
}

/** Error de un campo de dinero, o null si es válido. */
export function moneyError(text, { required = true, label = 'El monto', min = 0 } = {}) {
  if (!String(text ?? '').trim()) return required ? `${label} es obligatorio.` : null
  const value = parseMoney(text)
  if (Number.isNaN(value)) return `${label} debe ser un número con hasta 2 decimales.`
  if (value < min) return `${label} debe ser mayor o igual a ${min}.`
  return null
}

/** Devuelve solo los campos de `values` que difieren de `original` (para PATCH). */
export function pickChanged(original, values) {
  const changes = {}
  for (const [key, value] of Object.entries(values)) {
    if (!Object.is(original?.[key] ?? null, value ?? null)) changes[key] = value
  }
  return changes
}

/** Hay errores en el objeto de validación. */
export const hasErrors = (errors) => Object.keys(errors).length > 0

// ─── Imágenes ───────────────────────────────────────────────

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',')
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const PRODUCT_MAX_IMAGES = 10
export const PRODUCT_IMAGES_PER_UPLOAD = 5

/** Valida tipo y tamaño antes de subir (la API vuelve a validar el contenido). */
export function imageFileError(file) {
  if (!IMAGE_TYPES.includes(file.type)) return `"${file.name}" no es JPG, PNG o WEBP.`
  if (file.size > IMAGE_MAX_BYTES) return `"${file.name}" pesa más de 5 MB.`
  return null
}
