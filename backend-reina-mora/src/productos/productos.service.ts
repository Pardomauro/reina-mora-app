import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { paginate } from '../common/dto/pagination-query.dto.js';
import { toNumber } from '../common/utils/decimal.js';
import { isUniqueViolation } from '../common/utils/prisma-errors.js';
import { slugify } from '../common/utils/slugify.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProductoDto } from './dto/create-producto.dto.js';
import { AdminQueryProductosDto, QueryProductosDto } from './dto/query-productos.dto.js';
import { UpdateProductoDto } from './dto/update-producto.dto.js';
import { sincronizarColores } from './producto-colores.js';
import {
  INCLUDE_PRODUCTO,
  orderByProducto,
  toProductoAdmin,
  toProductoPublico,
} from './productos.mapper.js';

const MENSAJE_DUPLICADO = 'Ya existe un producto con ese nombre';

@Injectable()
export class ProductosService {
  constructor(private readonly prisma: PrismaService) {}

  // ───────────── Público ─────────────

  async findAllPublic(query: QueryProductosDto) {
    const where: Prisma.ProductoWhereInput = {
      activo: true,
      categoria: { activa: true, ...(query.categoria && { slug: query.categoria }) },
      ...(query.buscar && { nombre: { contains: query.buscar } }),
      ...(query.destacado !== undefined && { destacado: query.destacado }),
    };

    const [productos, total] = await this.prisma.$transaction([
      this.prisma.producto.findMany({
        where,
        include: INCLUDE_PRODUCTO,
        orderBy: orderByProducto(query.orden),
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.producto.count({ where }),
    ]);

    return paginate(productos.map(toProductoPublico), total, query);
  }

  async findBySlugPublic(slug: string) {
    const producto = await this.prisma.producto.findFirst({
      where: { slug, activo: true, categoria: { activa: true } },
      include: INCLUDE_PRODUCTO,
    });
    if (!producto) throw new NotFoundException('Producto no encontrado');
    return toProductoPublico(producto);
  }

  // ───────────── Admin ─────────────

  async findAllAdmin(query: AdminQueryProductosDto) {
    const where: Prisma.ProductoWhereInput = {
      ...(query.categoriaId && { categoriaId: query.categoriaId }),
      ...(query.buscar && { nombre: { contains: query.buscar } }),
      ...(query.activo !== undefined && { activo: query.activo }),
      ...(query.destacado !== undefined && { destacado: query.destacado }),
      ...(query.sinStock && { stock: 0 }),
      ...(query.conDescuento && { descuento: { not: null } }),
    };

    const [productos, total] = await this.prisma.$transaction([
      this.prisma.producto.findMany({
        where,
        include: INCLUDE_PRODUCTO,
        orderBy: orderByProducto(query.orden),
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.producto.count({ where }),
    ]);

    return paginate(productos.map(toProductoAdmin), total, query);
  }

  async findOneAdmin(id: number) {
    return toProductoAdmin(await this.findEntity(id));
  }

  async create(dto: CreateProductoDto) {
    await this.assertCategoriaActiva(dto.categoriaId);
    try {
      const producto = await this.prisma.$transaction(async (tx) => {
        const creado = await tx.producto.create({
          data: {
            categoriaId: dto.categoriaId,
            nombre: dto.nombre,
            slug: slugify(dto.nombre),
            descripcion: dto.descripcion,
            precio: dto.precio,
            costo: dto.costo,
            stock: dto.stock,
            destacado: dto.destacado,
          },
        });
        if (dto.colores?.length) {
          const stock = await sincronizarColores(tx, creado.id, dto.colores);
          if (stock !== null) await tx.producto.update({ where: { id: creado.id }, data: { stock } });
        }
        return tx.producto.findUniqueOrThrow({ where: { id: creado.id }, include: INCLUDE_PRODUCTO });
      });
      return toProductoAdmin(producto);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(MENSAJE_DUPLICADO);
      throw error;
    }
  }

  /**
   * Si cambia el precio, registra el cambio en el historial (misma transacción).
   * Si el producto tiene (o queda con) colores, el stock es la suma de los colores
   * y el `stock` enviado se ignora.
   */
  async update(id: number, dto: UpdateProductoDto, adminId: number) {
    const actual = await this.findEntity(id);

    if (dto.categoriaId !== undefined && dto.categoriaId !== actual.categoriaId) {
      await this.assertCategoriaActiva(dto.categoriaId);
    }

    const precioNuevo = dto.precio;
    const cambiaPrecio = precioNuevo !== undefined && !actual.precio.equals(precioNuevo);

    try {
      const producto = await this.prisma.$transaction(async (tx) => {
        if (cambiaPrecio) {
          await tx.historialPrecio.create({
            data: { productoId: id, adminId, precioAnterior: actual.precio, precioNuevo },
          });
        }

        let stock: number | undefined;
        if (dto.colores !== undefined) {
          // Con colores: la suma. Sin colores (lista vacía): el stock enviado, o el actual.
          stock = (await sincronizarColores(tx, id, dto.colores)) ?? dto.stock;
        } else if (actual.colores.length === 0) {
          stock = dto.stock;
        }

        return tx.producto.update({
          where: { id },
          data: {
            categoriaId: dto.categoriaId,
            nombre: dto.nombre,
            ...(dto.nombre && { slug: slugify(dto.nombre) }),
            descripcion: dto.descripcion,
            precio: dto.precio,
            costo: dto.costo,
            stock,
            destacado: dto.destacado,
            activo: dto.activo,
          },
          include: INCLUDE_PRODUCTO,
        });
      });
      return toProductoAdmin(producto);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(MENSAJE_DUPLICADO);
      throw error;
    }
  }

  /** Borrado lógico: deja de mostrarse pero conserva ventas e historial. */
  async remove(id: number) {
    await this.findEntity(id);
    const producto = await this.prisma.producto.update({
      where: { id },
      data: { activo: false },
      include: INCLUDE_PRODUCTO,
    });
    return toProductoAdmin(producto);
  }

  async historialPrecios(id: number) {
    await this.findEntity(id);
    const historial = await this.prisma.historialPrecio.findMany({
      where: { productoId: id },
      orderBy: { fecha: 'desc' },
      include: { admin: { select: { id: true, nombre: true } } },
    });
    return historial.map((h) => ({
      id: h.id,
      precioAnterior: toNumber(h.precioAnterior),
      precioNuevo: toNumber(h.precioNuevo),
      fecha: h.fecha,
      admin: h.admin,
    }));
  }

  // ───────────── Helpers ─────────────

  /** Busca el producto (activo o no) o lanza 404. Lo usan también las imágenes. */
  async findEntity(id: number) {
    const producto = await this.prisma.producto.findUnique({
      where: { id },
      include: INCLUDE_PRODUCTO,
    });
    if (!producto) throw new NotFoundException('Producto no encontrado');
    return producto;
  }

  private async assertCategoriaActiva(categoriaId: number) {
    const categoria = await this.prisma.categoria.findUnique({ where: { id: categoriaId } });
    if (!categoria) throw new BadRequestException('La categoría no existe');
    if (!categoria.activa) throw new BadRequestException('La categoría está desactivada');
  }
}
