import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { AdminPedidosService } from './admin-pedidos.service.js';
import { ActualizarPedidoDto } from './dto/actualizar-pedido.dto.js';
import { CambiarEstadoDto } from './dto/cambiar-estado.dto.js';
import { CrearVentaManualDto } from './dto/crear-venta-manual.dto.js';
import { QueryPedidosDto } from './dto/query-pedidos.dto.js';

/** Gestión de pedidos y ventas en el panel admin (requiere JWT). */
@Controller('admin/pedidos')
export class AdminPedidosController {
  constructor(private readonly adminPedidosService: AdminPedidosService) {}

  @Get()
  listar(@Query() query: QueryPedidosDto) {
    return this.adminPedidosService.listar(query);
  }

  @Get(':id')
  detalle(@Param('id', ParseIntPipe) id: number) {
    return this.adminPedidosService.detalle(id);
  }

  /** Venta manual (ej. presencial): queda CONFIRMADA y descuenta stock. */
  @Post()
  crearVentaManual(@Body() dto: CrearVentaManualDto) {
    return this.adminPedidosService.crearVentaManual(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarPedidoDto) {
    return this.adminPedidosService.actualizar(id, dto);
  }

  @Patch(':id/estado')
  cambiarEstado(@Param('id', ParseIntPipe) id: number, @Body() dto: CambiarEstadoDto) {
    return this.adminPedidosService.cambiarEstado(id, dto);
  }
}
