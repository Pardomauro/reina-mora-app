import { Module } from '@nestjs/common';
import { AdminPedidosController } from './admin-pedidos.controller.js';
import { AdminPedidosService } from './admin-pedidos.service.js';
import { PedidosController } from './pedidos.controller.js';
import { PedidosService } from './pedidos.service.js';

@Module({
  controllers: [PedidosController, AdminPedidosController],
  providers: [PedidosService, AdminPedidosService],
})
export class PedidosModule {}
