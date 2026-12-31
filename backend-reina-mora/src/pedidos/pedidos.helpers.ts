import { BadRequestException, ConflictException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { INCLUDE_PEDIDO } from './pedidos.mapper.js';

type Tx = Prisma.TransactionClient;

export interface ItemSnapshot {
  productoId: number;
  colorId: number | null;
  nombreProducto: string;
  nombreColor: string | null;
  /** Precio cobrado (ya con descuento, si lo hubo). */
  precioUnitario: Prisma.Decimal;
  /** Precio de lista y % aplicado; null si se vendió sin descuento. */
  precioLista: Prisma.Decimal | null;
  descuento: number | null;
  costoUnitario: Prisma.Decimal | null;
  cantidad: number;
}

/** 1 -> "RM-000001" */
export const formatCodigoPedido = (id: number) => `RM-${String(id).padStart(6, '0')}`;

/**
 * Crea el pedido con sus items y le asigna el código correlativo a partir
 * del id autoincremental (dentro de la misma transacción).
 * El total es la suma de los items más `costoEnvio` (0 si no hay envío).
 */
export async function crearPedidoConItems(
  tx: Tx,
  datos: Omit<Prisma.PedidoUncheckedCreateInput, 'codigo' | 'total' | 'items' | 'costoEnvio'> & {
    costoEnvio?: Prisma.Decimal;
  },
  items: ItemSnapshot[],
) {
  const itemsData = items.map((i) => ({
    ...i,
    subtotal: i.precioUnitario.mul(i.cantidad),
  }));
  const subtotal = itemsData.reduce((acc, i) => acc.add(i.subtotal), new Prisma.Decimal(0));
  const total = subtotal.add(datos.costoEnvio ?? 0);

  const creado = await tx.pedido.create({
    data: {
      ...datos,
      codigo: `TMP-${randomUUID().replace(/-/g, '').slice(0, 16)}`,
      total,
      items: { create: itemsData },
    },
  });

  return tx.pedido.update({
    where: { id: creado.id },
    data: { codigo: formatCodigoPedido(creado.id) },
    include: INCLUDE_PEDIDO,
  });
}

export interface MovimientoStock {
  productoId: number;
  /** Color del que sale/entra la mercadería; null si el producto no se vende por color. */
  colorId?: number | null;
  cantidad: number;
  nombreProducto: string;
  nombreColor?: string | null;
}

/** "Repasadores" · "Repasadores (Rojo)" */
export const nombreConColor = (nombre: string, color?: string | null) =>
  color ? `${nombre} (${color})` : nombre;

/**
 * Valida el color pedido contra los colores ACTIVOS del producto:
 * si el producto tiene colores, es obligatorio y debe ser uno de ellos; si no tiene, no se acepta.
 * Devuelve el color elegido, o null para un producto sin colores.
 */
export function elegirColor<C extends { id: number }>(
  nombreProducto: string,
  colores: C[],
  colorId?: number | null,
): C | null {
  if (colores.length === 0) {
    if (colorId) throw new BadRequestException(`"${nombreProducto}" no se vende por color`);
    return null;
  }
  if (!colorId) throw new BadRequestException(`Elegí un color de "${nombreProducto}"`);
  const color = colores.find((c) => c.id === colorId);
  if (!color) throw new BadRequestException(`Ese color de "${nombreProducto}" no está disponible`);
  return color;
}

const tieneColoresActivos =async (tx: Tx, productoId: number) =>
  (await tx.colorProducto.count({ where: { productoId, activo: true } })) > 0;

/**
 * Descuenta stock de forma atómica: el UPDATE solo afecta la fila si hay
 * stock suficiente, así dos confirmaciones simultáneas no dejan stock negativo.
 * Con color, descuenta del color y, en la misma cantidad, del total del producto.
 */
export async function descontarStock(tx: Tx, items: MovimientoStock[]) {
  for (const item of items) {
    const nombre = nombreConColor(item.nombreProducto, item.nombreColor);

    if (item.colorId) {
      const { count } = await tx.colorProducto.updateMany({
        where: { id: item.colorId, productoId: item.productoId, activo: true, stock: { gte: item.cantidad } },
        data: { stock: { decrement: item.cantidad } },
      });
      if (count === 0) {
        const color = await tx.colorProducto.findUnique({
          where: { id: item.colorId },
          select: { stock: true, activo: true },
        });
        throw new ConflictException(
          color?.activo
            ? `Stock insuficiente de "${nombre}": hay ${color.stock}, se necesitan ${item.cantidad}`
            : `El color de "${nombre}" ya no está disponible`,
        );
      }
      await tx.producto.update({
        where: { id: item.productoId },
        data: { stock: { decrement: item.cantidad } },
      });
      continue;
    }

    // Pedido anterior a que el producto tuviera colores: no se sabe de cuál descontar.
    if (await tieneColoresActivos(tx, item.productoId)) {
      throw new ConflictException(
        `"${nombre}" ahora se vende por color y este movimiento no indica cuál. ` +
          'Cancelalo y cargalo de nuevo eligiendo el color.',
      );
    }

    const { count } = await tx.producto.updateMany({
      where: { id: item.productoId, stock: { gte: item.cantidad } },
      data: { stock: { decrement: item.cantidad } },
    });
    if (count === 0) {
      const producto = await tx.producto.findUnique({
        where: { id: item.productoId },
        select: { stock: true },
      });
      throw new ConflictException(
        `Stock insuficiente de "${nombre}": hay ${producto?.stock ?? 0}, se necesitan ${item.cantidad}`,
      );
    }
  }
}

/**
 * Devuelve stock (cancelación de una venta, devolución, borrado de una pérdida).
 * - Con color activo: vuelve al color y al total.
 * - Con color desactivado: vuelve al color (queda registrado) pero no al total, porque ese color ya no se vende.
 * - Sin color, en un producto que ahora tiene colores: no se puede asignar a ninguno; se ajusta a mano.
 */
export async function devolverStock(
  tx: Tx,
  items: Pick<MovimientoStock, 'productoId' | 'colorId' | 'cantidad'>[],
) {
  for (const item of items) {
    if (item.colorId) {
      const color = await tx.colorProducto.findUnique({
        where: { id: item.colorId },
        select: { activo: true },
      });
      if (!color) continue; // el color se borró: no hay dónde devolverlo
      await tx.colorProducto.update({
        where: { id: item.colorId },
        data: { stock: { increment: item.cantidad } },
      });
      if (!color.activo) continue;
    } else if (await tieneColoresActivos(tx, item.productoId)) {
      continue;
    }

    await tx.producto.update({
      where: { id: item.productoId },
      data: { stock: { increment: item.cantidad } },
    });
  }
}
