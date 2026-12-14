import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { CrearPedidoDto } from './dto/crear-pedido.dto.js';
import { PedidosService } from './pedidos.service.js';

/** "Encargar pedido" desde la tienda (sin login). */
@Public()
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  /**
   * Crea el pedido desde el carrito y devuelve `whatsappUrl`:
   * el frontend solo tiene que redirigir a ese link.
   * Máximo 5 pedidos por minuto por IP (anti-spam).
   */
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  crear(@Body() dto: CrearPedidoDto) {
    return this.pedidosService.crearDesdeCarrito(dto);
  }
}
