import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { paginate } from '../common/dto/pagination-query.dto.js';
import { rangoFechas } from '../common/utils/fechas.js';
import { Prisma, TipoPerdida } from '../generated/prisma/client.js';
import { descontarStock, devolverStock, elegirColor } from '../pedidos/pedidos.helpers.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActualizarPerdidaDto } from './dto/actualizar-perdida.dto.js';
import { CrearPerdidaDto } from './dto/crear-perdida.dto.js';
import { QueryPerdidasDto } from './dto/query-perdidas.dto.js';
import { INCLUDE_PERDIDA, toPerdida } from './perdidas.mapper.js';

const CON_PRODUCTO: TipoPerdida[] = [TipoPerdida.ROTURA, TipoPerdida.ROBO];
const SIN_PRODUCTO: TipoPerdida[] = [TipoPerdida.GASTO, TipoPerdida.OTRO];

function validarFecha(fecha?: string): Date | undefined {
  if (!fecha) return undefined;
  const d = new Date(fecha);
  if (d.getTime() > Date.now() + 60_000) {
    throw new BadRequestException('La fecha de la pérdida no puede ser futura');
  }
  return d;
}

@Injectable()
export class PerdidasService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: QueryPerdidasDto) {
    const where: Prisma.PerdidaWhereInput = {
      ...(query.tipo && { tipo: query.tipo }),
      ...(query.productoId && { productoId: query.productoId }),
      ...(rangoFechas(query.desde, query.hasta) && { fecha: rangoFechas(query.desde, query.hasta) }),
    };

    const [perdidas, total] = await this.prisma.$transaction([
      this.prisma.perdida.findMany({
        where,
        include: INCLUDE_PERDIDA,
        orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.perdida.count({ where }),
    ]);

    return paginate(perdidas.map(toPerdida), total, query);
  }

  async detalle(id: number) {
    const perdida = await this.prisma.perdida.findUnique({ where: { id }, include: INCLUDE_PERDIDA });
    if (!perdida) throw new NotFoundException('Pérdida no encontrada');
    return toPerdida(perdida);
  }

  async crear(dto: CrearPerdidaDto, adminId: number) {
    this.validarReglasPorTipo(dto);
    const fecha = validarFecha(dto.fecha);

    const perdida = await this.prisma.$transaction(async (tx) => {
      let monto = dto.monto !== undefined ? new Prisma.Decimal(dto.monto) : undefined;
      let ajusteStock = 0;
      let colorId: number | null = null;

      if (dto.productoId !== undefined && dto.cantidad !== undefined) {
        const producto = await tx.producto.findUnique({
          where: { id: dto.productoId },
          include: { colores: { where: { activo: true }, select: { id: true, nombre: true } } },
        });
        if (!producto) throw new BadRequestException(`El producto ${dto.productoId} no existe`);

        const mueveStock = CON_PRODUCTO.includes(dto.tipo) || dto.reponerStock === true;
        // El color es obligatorio solo si se mueve stock; en una devolución sin reponer es informativo.
        const color =
          mueveStock || dto.colorId !== undefined
            ? elegirColor(producto.nombre, producto.colores, dto.colorId)
            : null;
        colorId = color?.id ?? null;
        const movimiento = {
          productoId: producto.id,
          colorId,
          cantidad: dto.cantidad,
          nombreProducto: producto.nombre,
          nombreColor: color?.nombre ?? null,
        };

        if (CON_PRODUCTO.includes(dto.tipo)) {
          await descontarStock(tx, [movimiento]);
          ajusteStock = -dto.cantidad;
          // Valor de la mercadería perdida: a costo si se conoce; si no, a precio de venta.
          monto ??= (producto.costo ?? producto.precio).mul(dto.cantidad);
        } else if (dto.reponerStock) {
          await devolverStock(tx, [movimiento]);
          ajusteStock = dto.cantidad;
        }
      }

      if (!monto || monto.lte(0)) {
        throw new BadRequestException('El monto de la pérdida debe ser mayor a 0');
      }

      return tx.perdida.create({
        data: {
          tipo: dto.tipo,
          productoId: dto.productoId,
          colorId,
          cantidad: dto.cantidad,
          ajusteStock,
          monto,
          descripcion: dto.descripcion || null,
          fecha,
          adminId,
        },
        include: INCLUDE_PERDIDA,
      });
    });

    return toPerdida(perdida);
  }

  async actualizar(id: number, dto: ActualizarPerdidaDto) {
    await this.detalle(id);
    const perdida = await this.prisma.perdida.update({
      where: { id },
      data: {
        monto: dto.monto !== undefined ? new Prisma.Decimal(dto.monto) : undefined,
        descripcion: dto.descripcion,
        fecha: validarFecha(dto.fecha),
      },
      include: INCLUDE_PERDIDA,
    });
    return toPerdida(perdida);
  }

  /** Borra una pérdida cargada por error y revierte su movimiento de stock. */
  async eliminar(id: number) {
    await this.prisma.$transaction(async (tx) => {
      const perdida = await tx.perdida.findUnique({
        where: { id },
        include: { producto: { select: { nombre: true } }, color: { select: { nombre: true } } },
      });
      if (!perdida) throw new NotFoundException('Pérdida no encontrada');

      if (perdida.productoId !== null && perdida.ajusteStock < 0) {
        await devolverStock(tx, [
          { productoId: perdida.productoId, colorId: perdida.colorId, cantidad: -perdida.ajusteStock },
        ]);
      } else if (perdida.productoId !== null && perdida.ajusteStock > 0) {
        // La devolución había repuesto stock: se vuelve a sacar (si todavía está).
        await descontarStock(tx, [
          {
            productoId: perdida.productoId,
            colorId: perdida.colorId,
            cantidad: perdida.ajusteStock,
            nombreProducto: perdida.producto?.nombre ?? `#${perdida.productoId}`,
            nombreColor: perdida.color?.nombre ?? null,
          },
        ]);
      }

      await tx.perdida.delete({ where: { id } });
    });
    return { mensaje: 'Pérdida eliminada' };
  }

  private validarReglasPorTipo(dto: CrearPerdidaDto) {
    const tieneProducto = dto.productoId !== undefined;
    const tieneCantidad = dto.cantidad !== undefined;

    if (tieneProducto !== tieneCantidad) {
      throw new BadRequestException('productoId y cantidad deben enviarse juntos');
    }
    if (dto.colorId !== undefined && !tieneProducto) {
      throw new BadRequestException('colorId requiere productoId y cantidad');
    }
    if (dto.reponerStock !== undefined && dto.tipo !== TipoPerdida.DEVOLUCION) {
      throw new BadRequestException('reponerStock solo aplica a devoluciones');
    }

    if (CON_PRODUCTO.includes(dto.tipo) && !tieneProducto) {
      throw new BadRequestException(`Una pérdida por ${dto.tipo} requiere productoId y cantidad`);
    }
    if (SIN_PRODUCTO.includes(dto.tipo)) {
      if (tieneProducto) {
        throw new BadRequestException(`Una pérdida de tipo ${dto.tipo} no lleva producto`);
      }
      if (!dto.descripcion) {
        throw new BadRequestException(`Una pérdida de tipo ${dto.tipo} requiere descripción`);
      }
    }
    if (dto.tipo === TipoPerdida.DEVOLUCION && dto.reponerStock && !tieneProducto) {
      throw new BadRequestException('Para reponer stock indicá productoId y cantidad');
    }
    if (!CON_PRODUCTO.includes(dto.tipo) && dto.monto === undefined) {
      throw new BadRequestException(`Una pérdida de tipo ${dto.tipo} requiere monto`);
    }
  }
}
