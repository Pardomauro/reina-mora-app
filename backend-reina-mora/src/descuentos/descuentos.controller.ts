import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AplicarDescuentoDto, QuitarDescuentoDto } from './dto/descuento.dto.js';
import { DescuentosService } from './descuentos.service.js';

/**
 * Rutas del panel admin (requieren JWT por el guard global).
 * Para listar los productos en promo: GET /admin/productos?conDescuento=true
 */
@Controller('admin/descuentos')
export class DescuentosController {
  constructor(private readonly descuentosService: DescuentosService) {}

  @Post('aplicar')
  @HttpCode(HttpStatus.OK)
  aplicar(@Body() dto: AplicarDescuentoDto) {
    return this.descuentosService.aplicar(dto);
  }

  @Post('quitar')
  @HttpCode(HttpStatus.OK)
  quitar(@Body() dto: QuitarDescuentoDto) {
    return this.descuentosService.quitar(dto);
  }
}
