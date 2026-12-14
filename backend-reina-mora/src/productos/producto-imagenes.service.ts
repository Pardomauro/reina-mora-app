import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { assertValidImages } from '../cloudinary/image-file.validator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReordenarImagenesDto } from './dto/reordenar-imagenes.dto.js';
import { ProductosService } from './productos.service.js';

export const MAX_IMAGENES_POR_PRODUCTO = 10;

@Injectable()
export class ProductoImagenesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
    private readonly productos: ProductosService,
  ) {}

  /** Sube a Cloudinary y guarda las URLs, a continuación de las imágenes existentes. */
  async agregar(productoId: number, files: Express.Multer.File[] | undefined) {
    const imagenes = assertValidImages(files);
    const producto = await this.productos.findEntity(productoId);

    if (producto.imagenes.length + imagenes.length > MAX_IMAGENES_POR_PRODUCTO) {
      throw new BadRequestException(
        `Un producto puede tener hasta ${MAX_IMAGENES_POR_PRODUCTO} imágenes (tiene ${producto.imagenes.length})`,
      );
    }

    const subidas = await this.cloudinary.subirVarias(imagenes, 'productos');
    const ordenInicial = Math.max(-1, ...producto.imagenes.map((i) => i.orden)) + 1;

    try {
      await this.prisma.imagenProducto.createMany({
        data: subidas.map((s, i) => ({
          productoId,
          url: s.url,
          publicId: s.publicId,
          orden: ordenInicial + i,
        })),
      });
    } catch (error) {
      await this.cloudinary.eliminarVarias(subidas.map((s) => s.publicId)); // evita huérfanas
      throw error;
    }

    return this.productos.findOneAdmin(productoId);
  }

  async eliminar(productoId: number, imagenId: number) {
    const imagen = await this.prisma.imagenProducto.findFirst({
      where: { id: imagenId, productoId },
    });
    if (!imagen) throw new NotFoundException('Imagen no encontrada en este producto');

    await this.prisma.imagenProducto.delete({ where: { id: imagenId } });
    await this.cloudinary.eliminar(imagen.publicId);

    return this.productos.findOneAdmin(productoId);
  }

  /** Recibe todos los ids en el orden deseado; el primero queda como imagen principal. */
  async reordenar(productoId: number, dto: ReordenarImagenesDto) {
    const producto = await this.productos.findEntity(productoId);
    const actuales = new Set(producto.imagenes.map((i) => i.id));

    const mismoConjunto =
      dto.imagenIds.length === actuales.size && dto.imagenIds.every((id) => actuales.has(id));
    if (!mismoConjunto) {
      throw new BadRequestException('Debe enviar los ids de todas las imágenes del producto, sin repetir');
    }

    await this.prisma.$transaction(
      dto.imagenIds.map((id, orden) =>
        this.prisma.imagenProducto.update({ where: { id }, data: { orden } }),
      ),
    );
    return this.productos.findOneAdmin(productoId);
  }
}
