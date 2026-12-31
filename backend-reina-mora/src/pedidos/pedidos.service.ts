import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { precioDeVenta } from '../common/utils/descuento.js';
import { EstadoPedido, OrigenPedido } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CrearPedidoDto } from './dto/crear-pedido.dto.js';
import { costoDeEnvio } from './envios.js';
import {
  crearPedidoConItems,
  elegirColor,
  nombreConColor,
  type ItemSnapshot,
} from './pedidos.helpers.js';
import { toPedidoPublico } from './pedidos.mapper.js';
import { armarLinkWhatsApp, armarMensajePedido } from './whatsapp-mensaje.js';

/** Pedidos que encargan los visitantes desde la tienda. */
@Injectable()
export class PedidosService {
  private readonly whatsappTienda: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.whatsappTienda = config.getOrThrow<string>('WHATSAPP_NUMBER');
  }

  /**
   * Convierte el carrito en un pedido PENDIENTE (con precios congelados),
   * vacía el carrito y devuelve el link de WhatsApp con el pedido armado.
   * El stock NO se descuenta acá: se descuenta cuando el admin confirma la venta.
   */
  async crearDesdeCarrito(dto: CrearPedidoDto) {
    const pedido = await this.prisma.$transaction(async (tx) => {
      const carrito = await tx.carrito.findUnique({
        where: { id: dto.cartToken },
        include: {
          items: {
            orderBy: { id: 'asc' },
            include: {
              producto: {
                include: {
                  categoria: true,
                  colores: { where: { activo: true }, select: { id: true, nombre: true, stock: true } },
                },
              },
            },
          },
        },
      });
      if (!carrito) throw new NotFoundException('Carrito no encontrado');
      if (carrito.items.length === 0) throw new BadRequestException('El carrito está vacío');

      const ahora = new Date();
      const items: ItemSnapshot[] = carrito.items.map(({ producto, cantidad, colorId }) => {
        if (!producto.activo || !producto.categoria.activa) {
          throw new BadRequestException(`"${producto.nombre}" ya no está disponible. Quitalo del carrito.`);
        }
        // Si el color dejó de estar disponible (o falta), elegirColor lo informa.
        const color = elegirColor(producto.nombre, producto.colores, colorId);
        const stock = color?.stock ?? producto.stock;
        if (cantidad > stock) {
          throw new BadRequestException(
            `Solo hay ${stock} unidades disponibles de "${nombreConColor(producto.nombre, color?.nombre)}"`,
          );
        }
        const venta = precioDeVenta(producto, ahora);
        return {
          productoId: producto.id,
          colorId: color?.id ?? null,
          nombreProducto: producto.nombre,
          nombreColor: color?.nombre ?? null,
          precioUnitario: venta.precioFinal,
          precioLista: venta.precioLista,
          descuento: venta.descuento,
          costoUnitario: producto.costo,
          cantidad,
        };
      });

      const creado = await crearPedidoConItems(
        tx,
        {
          clienteNombre: dto.nombreApellido,
          clienteTelefono: dto.telefono,
          clienteDireccion: dto.direccion || null,
          metodoEnvio: dto.metodoEnvio,
          costoEnvio: costoDeEnvio(dto.metodoEnvio),
          estado: EstadoPedido.PENDIENTE,
          origen: OrigenPedido.WEB,
        },
        items,
      );

      await tx.itemCarrito.deleteMany({ where: { carritoId: carrito.id } });
      return creado;
    });

    return {
      ...toPedidoPublico(pedido),
      whatsappUrl: armarLinkWhatsApp(this.whatsappTienda, armarMensajePedido(pedido)),
    };
  }
}
