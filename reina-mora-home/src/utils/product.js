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

/** Texto de disponibilidad para la ficha del producto. */
export function getStockLabel(stock) {
  if (stock <= 0) return 'Sin stock'
  if (stock === 1) return 'Última unidad'
  if (stock <= 3) return `Últimas ${stock} unidades`
  return 'En stock'
}
