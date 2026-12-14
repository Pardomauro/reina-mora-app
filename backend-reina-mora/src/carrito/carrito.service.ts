import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { toNumber } from '../common/utils/decimal.js';
import { precioDeVenta } from '../common/utils/descuento.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActualizarItemDto } from './dto/actualizar-item.dto.js';
import { AgregarItemDto, MAX_CANTIDAD_POR_ITEM } from './dto/agregar-item.dto.js';

export const MAX_PRODUCTOS_POR_CARRITO = 50;

const INCLUDE_ITEMS = {
  items: {
    orderBy: { id: 'asc' },
    include: {
      producto: {
        include: {
          categoria: { select: { activa: true } },
          imagenes: { select: { url: true }, orderBy: { orden: 'asc' }, take: 1 },
        },
      },
    },
  },
} satisfies Prisma.CarritoInclude;

type CarritoConItems = Prisma.CarritoGetPayload<{ include: typeof INCLUDE_ITEMS }>;
type ItemConProducto = CarritoConItems['items'][number];

const estaDisponible = (item: ItemConProducto) =>
  item.producto.activo && item.producto.categoria.activa;

@Injectable()
export class CarritoService {
  constructor(private readonly prisma: PrismaService) {}

  async crear() {
    const carrito = await this.prisma.carrito.create({ data: {}, include: INCLUDE_ITEMS });
    return this.toResponse(carrito, []);
  }

  /**
   * Devuelve el carrito con precios ACTUALES. Si algún producto fue desactivado,
   * lo quita y lo informa en `avisos`.
   */
  async obtener(token: string) {
    const carrito = await this.findCarrito(token);
    const noDisponibles = carrito.items.filter((i) => !estaDisponible(i));
    const avisos = noDisponibles.map(
      (i) => `"${i.producto.nombre}" ya no está disponible y se quitó del carrito`,
    );

    if (noDisponibles.length > 0) {
      await this.prisma.itemCarrito.deleteMany({
        where: { id: { in: noDisponibles.map((i) => i.id) } },
      });
    }
    await this.touch(token);

    const disponibles = { ...carrito, items: carrito.items.filter(estaDisponible) };
    return this.toResponse(disponibles, avisos);
  }

  async agregarItem(token: string, dto: AgregarItemDto) {
    const carrito = await this.findCarrito(token);
    const producto = await this.findProductoDisponible(dto.productoId);

    const existente = carrito.items.find((i) => i.productoId === dto.productoId);
    if (!existente && carrito.items.length >= MAX_PRODUCTOS_POR_CARRITO) {
      throw new BadRequestException(`El carrito admite hasta ${MAX_PRODUCTOS_POR_CARRITO} productos distintos`);
    }

    const cantidadFinal = (existente?.cantidad ?? 0) + dto.cantidad;
    this.assertCantidad(cantidadFinal, producto.stock, producto.nombre);

    await this.prisma.itemCarrito.upsert({
      where: { carritoId_productoId: { carritoId: token, productoId: dto.productoId } },
      create: { carritoId: token, productoId: dto.productoId, cantidad: cantidadFinal },
      update: { cantidad: cantidadFinal },
    });
    return this.obtener(token);
  }

  async actualizarItem(token: string, productoId: number, dto: ActualizarItemDto) {
    const item = await this.findItem(token, productoId);
    const producto = await this.findProductoDisponible(productoId);
    this.assertCantidad(dto.cantidad, producto.stock, producto.nombre);

    await this.prisma.itemCarrito.update({ where: { id: item.id }, data: { cantidad: dto.cantidad } });
    return this.obtener(token);
  }

  async quitarItem(token: string, productoId: number) {
    const item = await this.findItem(token, productoId);
    await this.prisma.itemCarrito.delete({ where: { id: item.id } });
    return this.obtener(token);
  }

  async vaciar(token: string) {
    await this.findCarrito(token);
    await this.prisma.itemCarrito.deleteMany({ where: { carritoId: token } });
    return this.obtener(token);
  }

  // ───────────── Helpers ─────────────

  private async findCarrito(token: string): Promise<CarritoConItems> {
    const carrito = await this.prisma.carrito.findUnique({
      where: { id: token },
      include: INCLUDE_ITEMS,
    });
    if (!carrito) throw new NotFoundException('Carrito no encontrado');
    return carrito;
  }

  private async findItem(token: string, productoId: number) {
    await this.findCarrito(token);
    const item = await this.prisma.itemCarrito.findUnique({
      where: { carritoId_productoId: { carritoId: token, productoId } },
    });
    if (!item) throw new NotFoundException('El producto no está en el carrito');
    return item;
  }

  private async findProductoDisponible(productoId: number) {
    const producto = await this.prisma.producto.findFirst({
      where: { id: productoId, activo: true, categoria: { activa: true } },
    });
    if (!producto) throw new NotFoundException('Producto no disponible');
    return producto;
  }

  private assertCantidad(cantidad: number, stock: number, nombre: string) {
    if (stock <= 0) throw new BadRequestException(`"${nombre}" no tiene stock`);
    if (cantidad > stock) {
      throw new BadRequestException(`Solo hay ${stock} unidades disponibles de "${nombre}"`);
    }
    if (cantidad > MAX_CANTIDAD_POR_ITEM) {
      throw new BadRequestException(`Máximo ${MAX_CANTIDAD_POR_ITEM} unidades por producto`);
    }
  }

  /** Marca actividad para que la limpieza automática no lo borre. */
  private async touch(token: string) {
    await this.prisma.carrito.update({ where: { id: token }, data: { updatedAt: new Date() } });
  }

  private toResponse(carrito: CarritoConItems, avisos: string[]) {
    const ahora = new Date();
    const items = carrito.items.map((i) => {
      const venta = precioDeVenta(i.producto, ahora);
      const precio = toNumber(venta.precioFinal);
      return {
        productoId: i.productoId,
        nombre: i.producto.nombre,
        slug: i.producto.slug,
        imagen: i.producto.imagenes[0]?.url ?? null,
        precio,
        precioLista: toNumber(venta.precioLista),
        descuento: venta.descuento,
        cantidad: i.cantidad,
        subtotal: Math.round(precio * i.cantidad * 100) / 100,
        stockDisponible: i.producto.stock,
        stockSuficiente: i.cantidad <= i.producto.stock,
      };
    });
    const total = Math.round(items.reduce((acc, i) => acc + i.subtotal, 0) * 100) / 100;

    return {
      token: carrito.id,
      items,
      cantidadTotal: items.reduce((acc, i) => acc + i.cantidad, 0),
      total,
      avisos,
    };
  }
}
