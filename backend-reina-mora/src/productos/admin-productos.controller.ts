import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CurrentAdmin } from '../auth/decorators/current-admin.decorator.js';
import type { AuthenticatedAdmin } from '../auth/interfaces/jwt-payload.interface.js';
import { imageUploadOptions, MAX_IMAGES_PER_UPLOAD } from '../cloudinary/image-file.validator.js';
import { CreateProductoDto } from './dto/create-producto.dto.js';
import { AdminQueryProductosDto } from './dto/query-productos.dto.js';
import { ReordenarImagenesDto } from './dto/reordenar-imagenes.dto.js';
import { UpdateProductoDto } from './dto/update-producto.dto.js';
import { ProductoImagenesService } from './producto-imagenes.service.js';
import { ProductosService } from './productos.service.js';

/** Rutas del panel admin (requieren JWT por el guard global). */
@Controller('admin/productos')
export class AdminProductosController {
  constructor(
    private readonly productosService: ProductosService,
    private readonly imagenesService: ProductoImagenesService,
  ) {}

  @Get()
  findAll(@Query() query: AdminQueryProductosDto) {
    return this.productosService.findAllAdmin(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.findOneAdmin(id);
  }

  @Post()
  create(@Body() dto: CreateProductoDto) {
    return this.productosService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductoDto,
    @CurrentAdmin() admin: AuthenticatedAdmin,
  ) {
    return this.productosService.update(id, dto, admin.id);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.remove(id);
  }

  @Get(':id/historial-precios')
  historialPrecios(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.historialPrecios(id);
  }

  // ───────────── Imágenes ─────────────

  /** multipart/form-data con uno o más archivos en el campo "imagenes" (máx. 5 por envío). */
  @Post(':id/imagenes')
  @UseInterceptors(FilesInterceptor('imagenes', MAX_IMAGES_PER_UPLOAD, imageUploadOptions))
  agregarImagenes(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.imagenesService.agregar(id, files);
  }

  @Patch(':id/imagenes/orden')
  reordenarImagenes(@Param('id', ParseIntPipe) id: number, @Body() dto: ReordenarImagenesDto) {
    return this.imagenesService.reordenar(id, dto);
  }

  @Delete(':id/imagenes/:imagenId')
  eliminarImagen(
    @Param('id', ParseIntPipe) id: number,
    @Param('imagenId', ParseIntPipe) imagenId: number,
  ) {
    return this.imagenesService.eliminar(id, imagenId);
  }
}
