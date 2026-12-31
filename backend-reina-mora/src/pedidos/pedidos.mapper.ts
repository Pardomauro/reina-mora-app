import { toNumber } from '../common/utils/decimal.js';
import type { Prisma } from '../generated/prisma/client.js';

export const INCLUDE_PEDIDO = {
  items: { orderBy: { id: 'asc' } },
} satisfies Prisma.PedidoInclude;

export type PedidoConItems = Prisma.PedidoGetPayload<{ include: typeof INCLUDE_PEDIDO }>;
type PedidoConConteo = Prisma.PedidoGetPayload<{ include: { _count: { select: { items: true } } } }>;

function camposBase(p: PedidoConConteo | PedidoConItems) {
  return {
    id: p.id,
    codigo: p.codigo,
    estado: p.estado,
    origen: p.origen,
    clienteNombre: p.clienteNombre,
    clienteTelefono: p.clienteTelefono,
    clienteDireccion: p.clienteDireccion,
    metodoEnvio: p.metodoEnvio,
    costoEnvio: toNumber(p.costoEnvio),
    total: toNumber(p.total),
    fechaConfirmacion: p.fechaConfirmacion,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/** Fila del listado del panel admin. */
export function toPedidoResumen(p: PedidoConConteo) {
  return { ...camposBase(p), cantidadItems: p._count.items };
}

/** Detalle completo (admin). */
export function toPedidoDetalle(p: PedidoConItems) {
  return {
    ...camposBase(p),
    notas: p.notas,
    items: p.items.map((i) => ({
      id: i.id,
      productoId: i.productoId,
      colorId: i.colorId,
      nombreProducto: i.nombreProducto,
      nombreColor: i.nombreColor,
      precioUnitario: toNumber(i.precioUnitario),
      precioLista: toNumber(i.precioLista),
      descuento: i.descuento,
      costoUnitario: toNumber(i.costoUnitario),
      cantidad: i.cantidad,
      subtotal: toNumber(i.subtotal),
    })),
  };
}

/** Respuesta al visitante que encargó el pedido (sin costos ni notas). */
export function toPedidoPublico(p: PedidoConItems) {
  return {
    codigo: p.codigo,
    estado: p.estado,
    clienteNombre: p.clienteNombre,
    metodoEnvio: p.metodoEnvio,
    costoEnvio: toNumber(p.costoEnvio),
    total: toNumber(p.total),
    items: p.items.map((i) => ({
      nombreProducto: i.nombreProducto,
      nombreColor: i.nombreColor,
      precioUnitario: toNumber(i.precioUnitario),
      precioLista: toNumber(i.precioLista),
      descuento: i.descuento,
      cantidad: i.cantidad,
      subtotal: toNumber(i.subtotal),
    })),
    createdAt: p.createdAt,
  };
}
