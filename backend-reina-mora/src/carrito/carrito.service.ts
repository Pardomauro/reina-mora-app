import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { toNumber } from '../common/utils/decimal.js';
import { precioDeVenta } from '../common/utils/descuento.js';
import type { Prisma } from '../generated/prisma/client.js';
import { elegirColor, nombreConColor } from '../pedidos/pedidos.helpers.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActualizarItemDto } from './dto/actualizar-item.dto.js';
import { AgregarItemDto, MAX_CANTIDAD_POR_ITEM } from './dto/agregar-item.dto.js';

export const MAX_PRODUCTOS_POR_CARRITO = 50;

const COLORES_ACTIVOS = {
  where: { activo: true },
  select: { id: true, nombre: true, hex: true, stock: true },
} satisfies Prisma.Producto$coloresArgs;

const INCLUDE_ITEMS = {
  items: {
    orderBy: { id: 'asc' },
    include: {
      color: { select: { id: true, nombre: true, hex: true, stock: true, activo: true } },
      producto: {
        include: {
          categoria: { select: { activa: true } },
          imagenes: { select: { url: true }, orderBy: { orden: 'asc' }, take: 1 },
          colores: COLORES_ACTIVOS,
        },
      },
    },
  },
} satisfies Prisma.CarritoInclude;

type CarritoConItems = Prisma.CarritoGetPayload<{ include: typeof INCLUDE_ITEMS }>;
type ItemConProducto = CarritoConItems['items'][number];

/** Motivo por el que un item ya no se puede comprar, o null si está disponible. */
function motivoNoDisponible(item: ItemConProducto): string | null {
  const { producto, color } = item;
  const nombre = nombreConColor(producto.nombre, color?.nombre);
  if (!producto.activo || !producto.categoria.activa) {
    return `"${nombre}" ya no está disponible y se quitó del carrito`;
  }
  if (item.colorId !== null && !color?.activo) {
    return `El color de "${nombre}" ya no está disponible y se quitó del carrito`;
  }
  if (item.colorId === null && producto.colores.length > 0) {
    return `"${producto.nombre}" ahora se vende por color: elegí uno y agregalo de nuevo`;
  }
  return null;
}

/** Stock disponible para el item: el del color, o el del producto si no se vende por color. */
const stockDe = (item: ItemConProducto) => item.color?.stock ?? item.producto.stock;

@Injectable()
export class CarritoService {
  constructor(private readonly prisma: PrismaService) {}

  async crear() {
    const carrito = await this.prisma.carrito.create({ data: {}, include: INCLUDE_ITEMS });
    return this.toResponse(carrito, []);
  }

  /**
   * Devuelve el carrito con precios ACTUALES. Si algún producto o color dejó de
   * estar disponible, lo quita y lo informa en `avisos`.
   */
  async obtener(token: string) {
    const carrito = await this.findCarrito(token);
    const avisos: string[] = [];
    const noDisponibles: number[] = [];

    for (const item of carrito.items) {
      const motivo = motivoNoDisponible(item);
      if (motivo) {
        avisos.push(motivo);
        noDisponibles.push(item.id);
      }
    }

    if (noDisponibles.length > 0) {
      await this.prisma.itemCarrito.deleteMany({ where: { id: { in: noDisponibles } } });
    }
    await this.touch(token);

    const disponibles = { ...carrito, items: carrito.items.filter((i) => !noDisponibles.includes(i.id)) };
    return this.toResponse(disponibles, avisos);
  }

  /** El mismo producto en dos colores ocupa dos renglones. */
  async agregarItem(token: string, dto: AgregarItemDto) {
    const carrito = await this.findCarrito(token);
    const producto = await this.findProductoDisponible(dto.productoId);
    const color = elegirColor(producto.nombre, producto.colores, dto.colorId);
    const colorId = color?.id ?? null;

    const existente = carrito.items.find((i) => i.productoId === dto.productoId && i.colorId === colorId);
    if (!existente && carrito.items.length >= MAX_PRODUCTOS_POR_CARRITO) {
      throw new BadRequestException(`El carrito admite hasta ${MAX_PRODUCTOS_POR_CARRITO} productos distintos`);
    }

    const cantidadFinal = (existente?.cantidad ?? 0) + dto.cantidad;
    this.assertCantidad(
      cantidadFinal,
      color?.stock ?? producto.stock,
      nombreConColor(producto.nombre, color?.nombre),
    );

    if (existente) {
      await this.prisma.itemCarrito.update({ where: { id: existente.id }, data: { cantidad: cantidadFinal } });
    } else {
      await this.prisma.itemCarrito.create({
        data: { carritoId: token, productoId: dto.productoId, colorId, cantidad: cantidadFinal },
      });
    }
    return this.obtener(token);
  }

  async actualizarItem(token: string, productoId: number, colorId: number | undefined, dto: ActualizarItemDto) {
    await this.findItem(token, productoId, colorId);
    const producto = await this.findProductoDisponible(productoId);
    const color = elegirColor(producto.nombre, producto.colores, colorId);
    this.assertCantidad(
      dto.cantidad,
      color?.stock ?? producto.stock,
      nombreConColor(producto.nombre, color?.nombre),
    );

    await this.prisma.itemCarrito.updateMany({
      where: { carritoId: token, productoId, colorId: colorId ?? null },
      data: { cantidad: dto.cantidad },
    });
    return this.obtener(token);
  }

  async quitarItem(token: string, productoId: number, colorId: number | undefined) {
    await this.findItem(token, productoId, colorId);
    await this.prisma.itemCarrito.deleteMany({
      where: { carritoId: token, productoId, colorId: colorId ?? null },
    });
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

  private async findItem(token: string, productoId: number, colorId: number | undefined) {
    await this.findCarrito(token);
    const item = await this.prisma.itemCarrito.findFirst({
      where: { carritoId: token, productoId, colorId: colorId ?? null },
    });
    if (!item) throw new NotFoundException('El producto no está en el carrito');
    return item;
  }

  private async findProductoDisponible(productoId: number) {
    const producto = await this.prisma.producto.findFirst({
      where: { id: productoId, activo: true, categoria: { activa: true } },
      include: { colores: COLORES_ACTIVOS },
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
      const stock = stockDe(i);
      return {
        productoId: i.productoId,
        colorId: i.colorId,
        color: i.color ? { id: i.color.id, nombre: i.color.nombre, hex: i.color.hex } : null,
        nombre: i.producto.nombre,
        slug: i.producto.slug,
        imagen: i.producto.imagenes[0]?.url ?? null,
        precio,
        precioLista: toNumber(venta.precioLista),
        descuento: venta.descuento,
        cantidad: i.cantidad,
        subtotal: Math.round(precio * i.cantidad * 100) / 100,
        stockDisponible: stock,
        stockSuficiente: i.cantidad <= stock,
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
