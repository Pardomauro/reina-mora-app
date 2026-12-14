import { Controller, Get, Query } from '@nestjs/common';
import {
  EvolucionQueryDto,
  RangoFechasDto,
  StockBajoQueryDto,
  TopProductosQueryDto,
} from './dto/estadisticas-query.dto.js';
import { EstadisticasService } from './estadisticas.service.js';

/**
 * Datos para los gráficos del panel (requiere JWT).
 * Ventas = pedidos CONFIRMADOS o ENTREGADOS, según su fecha de confirmación.
 */
@Controller('admin/estadisticas')
export class EstadisticasController {
  constructor(private readonly estadisticasService: EstadisticasService) {}

  @Get('resumen')
  resumen(@Query() query: RangoFechasDto) {
    return this.estadisticasService.resumen(query);
  }

  @Get('evolucion')
  evolucion(@Query() query: EvolucionQueryDto) {
    return this.estadisticasService.evolucion(query);
  }

  @Get('productos-mas-vendidos')
  productosMasVendidos(@Query() query: TopProductosQueryDto) {
    return this.estadisticasService.productosMasVendidos(query);
  }

  @Get('ventas-por-categoria')
  ventasPorCategoria(@Query() query: RangoFechasDto) {
    return this.estadisticasService.ventasPorCategoria(query);
  }

  @Get('perdidas-por-tipo')
  perdidasPorTipo(@Query() query: RangoFechasDto) {
    return this.estadisticasService.perdidasPorTipo(query);
  }

  @Get('stock-bajo')
  stockBajo(@Query() query: StockBajoQueryDto) {
    return this.estadisticasService.stockBajo(query);
  }
}
