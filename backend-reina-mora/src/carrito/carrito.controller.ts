import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { CarritoService } from './carrito.service.js';
import { ActualizarItemDto } from './dto/actualizar-item.dto.js';
import { AgregarItemDto } from './dto/agregar-item.dto.js';

/**
 * Carrito de visitantes (sin login). El frontend guarda el `token`
 * que devuelve POST /carrito y lo usa en las demás rutas.
 */
@Public()
@Controller('carrito')
export class CarritoController {
  constructor(private readonly carritoService: CarritoService) {}

  /** Límite para evitar que un bot llene la base de carritos vacíos. */
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  crear() {
    return this.carritoService.crear();
  }

  @Get(':token')
  obtener(@Param('token', ParseUUIDPipe) token: string) {
    return this.carritoService.obtener(token);
  }

  @Delete(':token')
  vaciar(@Param('token', ParseUUIDPipe) token: string) {
    return this.carritoService.vaciar(token);
  }

  @Post(':token/items')
  agregarItem(@Param('token', ParseUUIDPipe) token: string, @Body() dto: AgregarItemDto) {
    return this.carritoService.agregarItem(token, dto);
  }

  @Patch(':token/items/:productoId')
  actualizarItem(
    @Param('token', ParseUUIDPipe) token: string,
    @Param('productoId', ParseIntPipe) productoId: number,
    @Body() dto: ActualizarItemDto,
  ) {
    return this.carritoService.actualizarItem(token, productoId, dto);
  }

  @Delete(':token/items/:productoId')
  quitarItem(
    @Param('token', ParseUUIDPipe) token: string,
    @Param('productoId', ParseIntPipe) productoId: number,
  ) {
    return this.carritoService.quitarItem(token, productoId);
  }
}
