import { ConflictException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { INCLUDE_PEDIDO } from './pedidos.mapper.js';

type Tx = Prisma.TransactionClient;

export interface ItemSnapshot {
  productoId: number;
  nombreProducto: string;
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
 */
export async function crearPedidoConItems(
  tx: Tx,
  datos: Omit<Prisma.PedidoUncheckedCreateInput, 'codigo' | 'total' | 'items'>,
  items: ItemSnapshot[],
) {
  const itemsData = items.map((i) => ({
    ...i,
    subtotal: i.precioUnitario.mul(i.cantidad),
  }));
  const total = itemsData.reduce((acc, i) => acc.add(i.subtotal), new Prisma.Decimal(0));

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

/**
 * Descuenta stock de forma atómica: el UPDATE solo afecta la fila si hay
 * stock suficiente, así dos confirmaciones simultáneas no dejan stock negativo.
 */
export async function descontarStock(
  tx: Tx,
  items: { productoId: number; cantidad: number; nombreProducto: string }[],
) {
  for (const item of items) {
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
        `Stock insuficiente de "${item.nombreProducto}": hay ${producto?.stock ?? 0}, se necesitan ${item.cantidad}`,
      );
    }
  }
}

export async function devolverStock(tx: Tx, items: { productoId: number; cantidad: number }[]) {
  for (const item of items) {
    await tx.producto.update({
      where: { id: item.productoId },
      data: { stock: { increment: item.cantidad } },
    });
  }
}
