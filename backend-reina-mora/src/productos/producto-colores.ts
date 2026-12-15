import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { ColorProductoDto } from './dto/create-producto.dto.js';

type Tx = Prisma.TransactionClient;

/**
 * Clave para comparar nombres de color igual que MySQL (sin distinguir mayúsculas ni tildes):
 * "Rojo", "rojo" y "Rójo" son el mismo color.
 */
export const claveColor = (nombre: string) =>
  nombre
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();

export interface ColorExistente {
  id: number;
  nombre: string;
  activo: boolean;
}

export interface ColorAGuardar {
  /** undefined = color nuevo. */
  id?: number;
  nombre: string;
  hex: string | null;
  stock: number;
  orden: number;
}

/**
 * Decide qué hacer con la lista completa de colores que manda el admin:
 * - con `id`: edita ese color (debe ser de este producto);
 * - sin `id`: si ya existe uno con ese nombre (aunque esté desactivado) lo reutiliza; si no, lo crea;
 * - los colores activos que no vienen en la lista se quitan.
 */
export function planificarColores(existentes: ColorExistente[], pedidos: ColorProductoDto[]) {
  const porId = new Map(existentes.map((c) => [c.id, c]));
  const porClave = new Map(existentes.map((c) => [claveColor(c.nombre), c]));
  const clavesVistas = new Set<string>();
  const asignados = new Set<number>();

  const guardar: ColorAGuardar[] = pedidos.map((p, orden) => {
    const clave = claveColor(p.nombre);
    if (clavesVistas.has(clave)) {
      throw new BadRequestException(`El color "${p.nombre}" está repetido`);
    }
    clavesVistas.add(clave);

    const homonimo = porClave.get(clave);
    let id = p.id;
    if (id !== undefined) {
      if (!porId.has(id)) throw new BadRequestException(`El color ${id} no pertenece a este producto`);
      if (homonimo && homonimo.id !== id) {
        throw new BadRequestException(`Ya existe otro color llamado "${homonimo.nombre}" en este producto`);
      }
    } else {
      id = homonimo?.id;
    }

    if (id !== undefined) {
      if (asignados.has(id)) {
        throw new BadRequestException(`El color "${p.nombre}" ya existe en este producto`);
      }
      asignados.add(id);
    }
    return { id, nombre: p.nombre, hex: p.hex ?? null, stock: p.stock, orden };
  });

  const quitar = existentes.filter((c) => c.activo && !asignados.has(c.id)).map((c) => c.id);
  return { guardar, quitar };
}

/**
 * Aplica la lista de colores dentro de la transacción y devuelve el stock total
 * (suma de los colores), o null si el producto quedó sin colores.
 *
 * Un color que se quita se BORRA, salvo que figure en pedidos o pérdidas: ahí se
 * desactiva (stock 0) para conservar el historial.
 */
export async function sincronizarColores(
  tx: Tx,
  productoId: number,
  pedidos: ColorProductoDto[],
): Promise<number | null> {
  const existentes = await tx.colorProducto.findMany({
    where: { productoId },
    select: { id: true, nombre: true, activo: true },
  });
  const { guardar, quitar } = planificarColores(existentes, pedidos);

  if (quitar.length > 0) {
    const conHistorial = await tx.colorProducto.findMany({
      where: {
        id: { in: quitar },
        OR: [{ itemsPedido: { some: {} } }, { perdidas: { some: {} } }],
      },
      select: { id: true },
    });
    const idsConHistorial = conHistorial.map((c) => c.id);
    const idsABorrar = quitar.filter((id) => !idsConHistorial.includes(id));

    if (idsConHistorial.length > 0) {
      await tx.colorProducto.updateMany({
        where: { id: { in: idsConHistorial } },
        data: { activo: false, stock: 0 },
      });
    }
    if (idsABorrar.length > 0) {
      await tx.colorProducto.deleteMany({ where: { id: { in: idsABorrar } } });
    }
  }

  for (const { id, ...datos } of guardar) {
    if (id !== undefined) {
      await tx.colorProducto.update({ where: { id }, data: { ...datos, activo: true } });
    } else {
      await tx.colorProducto.create({ data: { ...datos, productoId } });
    }
  }

  return guardar.length > 0 ? guardar.reduce((acc, c) => acc + c.stock, 0) : null;
}
