import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { paginate } from '../common/dto/pagination-query.dto.js';
import { precioDeVenta } from '../common/utils/descuento.js';
import { EstadoPedido, OrigenPedido, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActualizarPedidoDto } from './dto/actualizar-pedido.dto.js';
import { CambiarEstadoDto } from './dto/cambiar-estado.dto.js';
import { CrearVentaManualDto } from './dto/crear-venta-manual.dto.js';
import { QueryPedidosDto } from './dto/query-pedidos.dto.js';
import {
  crearPedidoConItems,
  descontarStock,
  devolverStock,
  elegirColor,
  type ItemSnapshot,
} from './pedidos.helpers.js';
import { INCLUDE_PEDIDO, toPedidoDetalle, toPedidoResumen } from './pedidos.mapper.js';

/**
 * Transiciones permitidas. CONFIRMADO = venta realizada.
 * ENTREGADO y CANCELADO son estados finales.
 */
const TRANSICIONES: Record<EstadoPedido, EstadoPedido[]> = {
  PENDIENTE: [EstadoPedido.CONFIRMADO, EstadoPedido.CANCELADO],
  CONFIRMADO: [EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO],
  ENTREGADO: [],
  CANCELADO: [],
};

/** Convierte "YYYY-MM-DD" a medianoche local. */
const inicioDelDia = (fecha: string) => new Date(`${fecha}T00:00:00`);

@Injectable()
export class AdminPedidosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(query: QueryPedidosDto) {
    const hastaExclusivo = query.hasta ? inicioDelDia(query.hasta) : undefined;
    hastaExclusivo?.setDate(hastaExclusivo.getDate() + 1);

    const where: Prisma.PedidoWhereInput = {
      ...(query.estado && { estado: query.estado }),
      ...(query.origen && { origen: query.origen }),
      ...((query.desde || hastaExclusivo) && {
        createdAt: {
          ...(query.desde && { gte: inicioDelDia(query.desde) }),
          ...(hastaExclusivo && { lt: hastaExclusivo }),
        },
      }),
      ...(query.buscar && {
        OR: [
          { codigo: { contains: query.buscar } },
          { clienteNombre: { contains: query.buscar } },
          { clienteTelefono: { contains: query.buscar } },
        ],
      }),
    };

    const [pedidos, total] = await this.prisma.$transaction([
      this.prisma.pedido.findMany({
        where,
        include: { _count: { select: { items: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.pedido.count({ where }),
    ]);

    return paginate(pedidos.map(toPedidoResumen), total, query);
  }

  async detalle(id: number) {
    const pedido = await this.prisma.pedido.findUnique({ where: { id }, include: INCLUDE_PEDIDO });
    if (!pedido) throw new NotFoundException('Pedido no encontrado');
    return toPedidoDetalle(pedido);
  }

  async actualizar(id: number, dto: ActualizarPedidoDto) {
    await this.detalle(id);
    const pedido = await this.prisma.pedido.update({
      where: { id },
      data: {
        clienteNombre: dto.clienteNombre,
        clienteTelefono: dto.clienteTelefono,
        clienteDireccion: dto.clienteDireccion,
        clienteEmail: dto.clienteEmail,
        notas: dto.notas,
      },
      include: INCLUDE_PEDIDO,
    });
    return toPedidoDetalle(pedido);
  }

  /**
   * - PENDIENTE  -> CONFIRMADO: es una venta; descuenta stock y registra la fecha.
   * - CONFIRMADO -> CANCELADO : devuelve el stock.
   * - PENDIENTE  -> CANCELADO : no toca stock (nunca se descontó).
   */
  async cambiarEstado(id: number, { estado: nuevo }: CambiarEstadoDto) {
    const pedido = await this.prisma.$transaction(async (tx) => {
      const actual = await tx.pedido.findUnique({ where: { id }, include: INCLUDE_PEDIDO });
      if (!actual) throw new NotFoundException('Pedido no encontrado');

      if (!TRANSICIONES[actual.estado].includes(nuevo)) {
        throw new BadRequestException(
          `No se puede pasar de ${actual.estado} a ${nuevo}` +
            (TRANSICIONES[actual.estado].length
              ? ` (permitido: ${TRANSICIONES[actual.estado].join(', ')})`
              : ' (estado final)'),
        );
      }

      // Bloqueo optimista: si otro request cambió el estado en paralelo, no se aplica dos veces.
      const { count } = await tx.pedido.updateMany({
        where: { id, estado: actual.estado },
        data: {
          estado: nuevo,
          ...(nuevo === EstadoPedido.CONFIRMADO && { fechaConfirmacion: new Date() }),
        },
      });
      if (count === 0) throw new ConflictException('El pedido fue modificado por otra operación. Recargá e intentá de nuevo.');

      if (nuevo === EstadoPedido.CONFIRMADO) await descontarStock(tx, actual.items);
      if (actual.estado === EstadoPedido.CONFIRMADO && nuevo === EstadoPedido.CANCELADO) {
        await devolverStock(tx, actual.items);
      }

      return tx.pedido.findUniqueOrThrow({ where: { id }, include: INCLUDE_PEDIDO });
    });
    return toPedidoDetalle(pedido);
  }

  /** Venta cargada por el admin: queda CONFIRMADA y descuenta stock en el acto. */
  async crearVentaManual(dto: CrearVentaManualDto) {
    const ids = dto.items.map((i) => i.productoId);
    const renglones = dto.items.map((i) => `${i.productoId}:${i.colorId ?? ''}`);
    if (new Set(renglones).size !== renglones.length) {
      throw new BadRequestException('Hay productos repetidos: unificá las cantidades en un solo item');
    }

    const fecha = dto.fecha ? new Date(dto.fecha) : new Date();
    if (fecha.getTime() > Date.now() + 60_000) {
      throw new BadRequestException('La fecha de la venta no puede ser futura');
    }

    const pedido = await this.prisma.$transaction(async (tx) => {
      const productos = await tx.producto.findMany({
        where: { id: { in: ids } },
        include: { colores: { where: { activo: true }, select: { id: true, nombre: true } } },
      });
      const porId = new Map(productos.map((p) => [p.id, p]));

      const ahora = new Date();
      const items: ItemSnapshot[] = dto.items.map((i) => {
        const producto = porId.get(i.productoId);
        if (!producto) throw new BadRequestException(`El producto ${i.productoId} no existe`);
        const color = elegirColor(producto.nombre, producto.colores, i.colorId);
        // Un precio especial manda sobre la promo; si no, se cobra el precio con descuento vigente.
        const venta =
          i.precioUnitario !== undefined
            ? { precioFinal: new Prisma.Decimal(i.precioUnitario), precioLista: null, descuento: null }
            : precioDeVenta(producto, ahora);
        return {
          productoId: producto.id,
          colorId: color?.id ?? null,
          nombreProducto: producto.nombre,
          nombreColor: color?.nombre ?? null,
          precioUnitario: venta.precioFinal,
          precioLista: venta.precioLista,
          descuento: venta.descuento,
          costoUnitario: producto.costo,
          cantidad: i.cantidad,
        };
      });

      await descontarStock(tx, items);

      return crearPedidoConItems(
        tx,
        {
          clienteNombre: dto.clienteNombre,
          clienteTelefono: dto.clienteTelefono,
          clienteDireccion: dto.clienteDireccion,
          clienteEmail: dto.clienteEmail,
          notas: dto.notas,
          estado: EstadoPedido.CONFIRMADO,
          origen: OrigenPedido.MANUAL,
          fechaConfirmacion: fecha,
        },
        items,
      );
    });
    return toPedidoDetalle(pedido);
  }
}
