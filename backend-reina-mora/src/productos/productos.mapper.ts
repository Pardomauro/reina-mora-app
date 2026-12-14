import { toNumber } from '../common/utils/decimal.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { OrdenProducto } from './dto/query-productos.dto.js';

export const INCLUDE_PRODUCTO = {
  categoria: { select: { id: true, nombre: true, slug: true } },
  imagenes: { select: { id: true, url: true, orden: true }, orderBy: { orden: 'asc' } },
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

/** Lo que ve un visitante: sin costo ni datos internos. */
export function toProductoPublico(p: ProductoConRelaciones) {
  return {
    id: p.id,
    nombre: p.nombre,
    slug: p.slug,
    descripcion: p.descripcion,
    precio: toNumber(p.precio),
    stock: p.stock,
    destacado: p.destacado,
    categoria: p.categoria,
    imagenes: p.imagenes,
  };
}

/** Lo que ve el admin: todo, incluido costo y estado. */
export function toProductoAdmin(p: ProductoConRelaciones) {
  return {
    ...toProductoPublico(p),
    categoriaId: p.categoriaId,
    costo: toNumber(p.costo),
    activo: p.activo,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}
