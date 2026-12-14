import { BadRequestException, Injectable } from '@nestjs/common';
import { finDeDescuento } from '../common/utils/descuento.js';
import { formatDia, inicioDelDia } from '../common/utils/fechas.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AlcanceDescuentoDto, AplicarDescuentoDto, QuitarDescuentoDto } from './dto/descuento.dto.js';

/**
 * Aplica o quita descuentos en lote. Solo toca `descuento` y `descuentoHasta`:
 * el precio de lista y el historial de precios no cambian.
 */
@Injectable()
export class DescuentosService {
  constructor(private readonly prisma: PrismaService) {}

  /** Reemplaza la promo que tuvieran los productos elegidos. `todos` = todos los activos. */
  async aplicar(dto: AplicarDescuentoDto) {
    const fin = dto.hasta ? this.validarHasta(dto.hasta) : null;
    const where = await this.whereDelAlcance(dto, { activo: true });

    const { count } = await this.prisma.producto.updateMany({
      where,
      data: { descuento: dto.porcentaje, descuentoHasta: fin },
    });
    return { actualizados: count };
  }

  /** `todos` = todos los productos con descuento cargado (activos o no). */
  async quitar(dto: QuitarDescuentoDto) {
    const where = await this.whereDelAlcance(dto, { descuento: { not: null } });

    const { count } = await this.prisma.producto.updateMany({
      where,
      data: { descuento: null, descuentoHasta: null },
    });
    return { actualizados: count };
  }

  // ───────────── Helpers ─────────────

  private async whereDelAlcance(
    dto: AlcanceDescuentoDto,
    whereTodos: Prisma.ProductoWhereInput,
  ): Promise<Prisma.ProductoWhereInput> {
    const conLista = dto.productoIds !== undefined;
    const conTodos = dto.todos === true;
    if (conLista && conTodos) {
      throw new BadRequestException('Elegí productos (productoIds) o todos (todos: true), no ambos');
    }
    if (!conLista && !conTodos) {
      throw new BadRequestException('Elegí al menos un producto (productoIds) o todos (todos: true)');
    }
    if (conTodos) return whereTodos;

    const ids = dto.productoIds!;
    const existentes = await this.prisma.producto.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    if (existentes.length !== ids.length) {
      const encontrados = new Set(existentes.map((p) => p.id));
      const faltantes = ids.filter((id) => !encontrados.has(id));
      throw new BadRequestException(`No existen los productos: ${faltantes.join(', ')}`);
    }
    return { id: { in: ids } };
  }

  /** Fecha real y no pasada (hoy está permitido). Devuelve el fin exclusivo a guardar. */
  private validarHasta(hasta: string): Date {
    const dia = inicioDelDia(hasta);
    if (Number.isNaN(dia.getTime()) || formatDia(dia) !== hasta) {
      throw new BadRequestException('hasta no es una fecha válida');
    }
    if (hasta < formatDia(new Date())) {
      throw new BadRequestException('hasta no puede ser una fecha pasada');
    }
    return finDeDescuento(hasta);
  }
}
