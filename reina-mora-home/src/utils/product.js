/** URL de la imagen principal (la de menor `orden`) o null. */
export function getMainImage(product) {
  return getSortedImages(product)[0]?.url ?? null
}

/** Imágenes ordenadas por `orden`. */
export function getSortedImages(product) {
  return [...(product?.imagenes ?? [])].sort((a, b) => a.orden - b.orden)
}

/**
 * Precio con un % de descuento, redondeado a centavos como el backend
 * (en centavos enteros para evitar errores de coma flotante: 10,01 − 50 % = 5,01).
 */
export function applyDiscount(price, percent) {
  const cents = Math.round(Number(price) * 100)
  return Math.round((cents * (100 - percent)) / 100) / 100
}

/** true si el producto se vende por color (hay que elegir uno para comprarlo). */
export function hasColors(product) {
  return (product?.colores?.length ?? 0) > 0
}

/** "Repasadores" · "Repasadores (Rojo)" */
export function withColor(name, color) {
  return color ? `${name} (${color})` : name
}

// ─── Editor de colores (admin) ──────────────────────────────

let colorRowSequence = 0

/** Fila nueva del editor (sin `id`: la API la crea al guardar). */
export const newColorRow = () => ({ key: `nuevo-${++colorRowSequence}`, id: undefined, nombre: '', hex: '', stock: '0' })

/** Filas editables a partir de los colores que devuelve la API. */
export const toColorRows = (colores = []) =>
  colores.map((color) => ({
    key: `id-${color.id}`,
    id: color.id,
    nombre: color.nombre,
    hex: color.hex ?? '',
    stock: String(color.stock),
  }))

/** Clave única de un renglón del carrito: el mismo producto en dos colores son dos renglones. */
export function cartItemKey(item) {
  return `${item.productoId}:${item.colorId ?? ''}`
}

/** Texto de disponibilidad para la ficha del producto. */
export function getStockLabel(stock) {
  if (stock <= 0) return 'Sin stock'
  if (stock === 1) return 'Última unidad'
  if (stock <= 3) return `Últimas ${stock} unidades`
  return 'En stock'
}
