import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { CurrentAdmin } from '../auth/decorators/current-admin.decorator.js';
import type { AuthenticatedAdmin } from '../auth/interfaces/jwt-payload.interface.js';
import { ActualizarPerdidaDto } from './dto/actualizar-perdida.dto.js';
import { CrearPerdidaDto } from './dto/crear-perdida.dto.js';
import { QueryPerdidasDto } from './dto/query-perdidas.dto.js';
import { PerdidasService } from './perdidas.service.js';

/** Registro de pérdidas en el panel admin (requiere JWT). */
@Controller('admin/perdidas')
export class PerdidasController {
  constructor(private readonly perdidasService: PerdidasService) {}

  @Get()
  listar(@Query() query: QueryPerdidasDto) {
    return this.perdidasService.listar(query);
  }

  @Get(':id')
  detalle(@Param('id', ParseIntPipe) id: number) {
    return this.perdidasService.detalle(id);
  }

  @Post()
  crear(@Body() dto: CrearPerdidaDto, @CurrentAdmin() admin: AuthenticatedAdmin) {
    return this.perdidasService.crear(dto, admin.id);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarPerdidaDto) {
    return this.perdidasService.actualizar(id, dto);
  }

  @Delete(':id')
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.perdidasService.eliminar(id);
  }
}
