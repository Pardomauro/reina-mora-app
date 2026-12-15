import { toNumber } from '../common/utils/decimal.js';
import { precioDeVenta, ultimoDiaDeDescuento } from '../common/utils/descuento.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { OrdenProducto } from './dto/query-productos.dto.js';

export const INCLUDE_PRODUCTO = {
  categoria: { select: { id: true, nombre: true, slug: true } },
  imagenes: { select: { id: true, url: true, orden: true }, orderBy: { orden: 'asc' } },
  // Solo los activos: los desactivados existen para conservar el historial de pedidos.
  colores: {
    where: { activo: true },
    select: { id: true, nombre: true, hex: true, stock: true },
    orderBy: [{ orden: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ProductoInclude;

export type ProductoConRelaciones = Prisma.ProductoGetPayload<{ include: typeof INCLUDE_PRODUCTO }>;

export function orderByProducto(orden: OrdenProducto): Prisma.ProductoOrderByWithRelationInput {
  switch (orden) {
    case 'precio_asc':
      return { precio: 'asc' };
    case 'precio_desc':
      return { precio: 'desc' };
    case 'nombre':
      return { nombre: 'asc' };
    default:
      return { createdAt: 'desc' };
  }
}

/**
 * Lo que ve un visitante: sin costo ni datos internos.
 * `precio` es el precio a pagar (con el descuento vigente aplicado);
 * `precioLista`, `descuento` y `descuentoHasta` solo vienen con valor si hay promo vigente.
 */
export function toProductoPublico(p: ProductoConRelaciones) {
  const venta = precioDeVenta(p);
  return {
    id: p.id,
    nombre: p.nombre,
    slug: p.slug,
    descripcion: p.descripcion,
    precio: toNumber(venta.precioFinal),
    precioLista: toNumber(venta.precioLista),
    descuento: venta.descuento,
    descuentoHasta: venta.descuento ? ultimoDiaDeDescuento(p.descuentoHasta) : null,
    stock: p.stock,
    destacado: p.destacado,
    categoria: p.categoria,
    imagenes: p.imagenes,
    // Vacío = se vende sin elegir color. Con colores, el visitante debe elegir uno con stock.
    colores: p.colores,
  };
}

/**
 * Lo que ve el admin: todo, incluido costo y estado.
 * `precio` es el precio de LISTA (el que se edita); la promo va aparte, aunque esté vencida.
 */
export function toProductoAdmin(p: ProductoConRelaciones) {
  const venta = precioDeVenta(p);
  return {
    id: p.id,
    nombre: p.nombre,
    slug: p.slug,
    descripcion: p.descripcion,
    precio: toNumber(p.precio),
    descuento: p.descuento,
    descuentoHasta: ultimoDiaDeDescuento(p.descuentoHasta),
    descuentoVigente: venta.descuento !== null,
    precioFinal: toNumber(venta.precioFinal),
    stock: p.stock,
    destacado: p.destacado,
    categoria: p.categoria,
    imagenes: p.imagenes,
    colores: p.colores,
    categoriaId: p.categoriaId,
    costo: toNumber(p.costo),
    activo: p.activo,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}
