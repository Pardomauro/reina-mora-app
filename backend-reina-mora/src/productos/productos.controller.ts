import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator.js';
import { QueryProductosDto } from './dto/query-productos.dto.js';
import { ProductosService } from './productos.service.js';

/** Rutas públicas de la tienda. */
@Public()
@Controller('productos')
export class ProductosController {
  constructor(private readonly productosService: ProductosService) {}

  /** GET /productos?categoria=slug&buscar=&destacado=true&orden=precio_asc&page=1&limit=12 */
  @Get()
  findAll(@Query() query: QueryProductosDto) {
    return this.productosService.findAllPublic(query);
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string) {
    return this.productosService.findBySlugPublic(slug);
  }
}
