import { Prisma } from '../../generated/prisma/client.js';
import { formatDia, inicioDelDia, sumarDias } from './fechas.js';

/**
 * Descuentos por producto.
 * - `precio` del producto es SIEMPRE el precio de lista; el descuento se calcula encima.
 * - `descuentoHasta` se guarda como fin EXCLUSIVO: 00:00 (hora local) del día siguiente
 *   al último día de la promo. Así "hasta 31/12" vale todo el 31 hasta las 23:59.
 */

export const DESCUENTO_MIN = 1;
export const DESCUENTO_MAX = 90;

export interface ConDescuento {
  precio: Prisma.Decimal;
  descuento: number | null;
  descuentoHasta: Date | null;
}

/** % vigente ahora, o null si no tiene o ya venció. */
export function descuentoVigente(p: Omit<ConDescuento, 'precio'>, ahora = new Date()): number | null {
  if (!p.descuento) return null;
  if (p.descuentoHasta && ahora.getTime() >= p.descuentoHasta.getTime()) return null;
  return p.descuento;
}

/** precio × (1 − %/100), redondeado a 2 decimales. */
export function aplicarDescuento(precio: Prisma.Decimal, porcentaje: number): Prisma.Decimal {
  return precio
    .mul(100 - porcentaje)
    .div(100)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** Precio que se cobra hoy y, si hay promo vigente, el de lista y el %. */
export function precioDeVenta(p: ConDescuento, ahora = new Date()) {
  const descuento = descuentoVigente(p, ahora);
  return descuento
    ? { precioFinal: aplicarDescuento(p.precio, descuento), precioLista: p.precio, descuento }
    : { precioFinal: p.precio, precioLista: null, descuento: null };
}

/** "YYYY-MM-DD" (último día, inclusivo) -> fin exclusivo que se guarda en la base. */
export const finDeDescuento = (ultimoDia: string) => sumarDias(inicioDelDia(ultimoDia), 1);

/** Fin exclusivo guardado -> "YYYY-MM-DD" del último día de la promo (para la API). */
export const ultimoDiaDeDescuento = (fin: Date | null) =>
  fin ? formatDia(sumarDias(fin, -1)) : null;
