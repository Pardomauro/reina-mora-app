import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { assertValidImages } from '../cloudinary/image-file.validator.js';
import { isUniqueViolation } from '../common/utils/prisma-errors.js';
import { slugify } from '../common/utils/slugify.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCategoriaDto } from './dto/create-categoria.dto.js';
import { UpdateCategoriaDto } from './dto/update-categoria.dto.js';

/** Campos visibles para los visitantes de la tienda. */
const SELECT_PUBLICO = {
  id: true,
  nombre: true,
  slug: true,
  descripcion: true,
  imagenUrl: true,
} satisfies Prisma.CategoriaSelect;

@Injectable()
export class CategoriasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  // ───────────── Público ─────────────

  findAllPublic() {
    return this.prisma.categoria.findMany({
      where: { activa: true },
      select: SELECT_PUBLICO,
      orderBy: { nombre: 'asc' },
    });
  }

  async findBySlugPublic(slug: string) {
    const categoria = await this.prisma.categoria.findFirst({
      where: { slug, activa: true },
      select: SELECT_PUBLICO,
    });
    if (!categoria) throw new NotFoundException('Categoría no encontrada');
    return categoria;
  }

  // ───────────── Admin ─────────────

  findAllAdmin() {
    return this.prisma.categoria.findMany({
      orderBy: { nombre: 'asc' },
      include: { _count: { select: { productos: true } } },
    });
  }

  async findOneAdmin(id: number) {
    const categoria = await this.prisma.categoria.findUnique({
      where: { id },
      include: { _count: { select: { productos: true } } },
    });
    if (!categoria) throw new NotFoundException('Categoría no encontrada');
    return categoria;
  }

  async create(dto: CreateCategoriaDto) {
    try {
      return await this.prisma.categoria.create({
        data: { nombre: dto.nombre, descripcion: dto.descripcion, slug: slugify(dto.nombre) },
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Ya existe una categoría con ese nombre');
      throw error;
    }
  }

  async update(id: number, dto: UpdateCategoriaDto) {
    await this.findOneAdmin(id);
    try {
      return await this.prisma.categoria.update({
        where: { id },
        data: {
          nombre: dto.nombre,
          descripcion: dto.descripcion,
          activa: dto.activa,
          ...(dto.nombre && { slug: slugify(dto.nombre) }),
        },
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Ya existe una categoría con ese nombre');
      throw error;
    }
  }

  /** Borrado lógico: se oculta de la tienda pero conserva el historial. */
  async remove(id: number) {
    await this.findOneAdmin(id);
    return this.prisma.categoria.update({ where: { id }, data: { activa: false } });
  }

  // ───────────── Imagen ─────────────

  async setImagen(id: number, file: Express.Multer.File | undefined) {
    const [imagen] = assertValidImages(file ? [file] : undefined);
    const categoria = await this.findOneAdmin(id);

    const subida = await this.cloudinary.subir(imagen, 'categorias');
    try {
      const actualizada = await this.prisma.categoria.update({
        where: { id },
        data: { imagenUrl: subida.url, imagenPublicId: subida.publicId },
      });
      if (categoria.imagenPublicId) await this.cloudinary.eliminar(categoria.imagenPublicId);
      return actualizada;
    } catch (error) {
      await this.cloudinary.eliminar(subida.publicId); // evita imagen huérfana
      throw error;
    }
  }

  async removeImagen(id: number) {
    const categoria = await this.findOneAdmin(id);
    const actualizada = await this.prisma.categoria.update({
      where: { id },
      data: { imagenUrl: null, imagenPublicId: null },
    });
    if (categoria.imagenPublicId) await this.cloudinary.eliminar(categoria.imagenPublicId);
    return actualizada;
  }
}
