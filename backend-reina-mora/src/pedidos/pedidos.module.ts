import { Module } from '@nestjs/common';
import { AdminPedidosController } from './admin-pedidos.controller.js';
import { AdminPedidosService } from './admin-pedidos.service.js';
import { EnviosController } from './envios.controller.js';
import { PedidosController } from './pedidos.controller.js';
import { PedidosService } from './pedidos.service.js';

@Module({
  controllers: [PedidosController, AdminPedidosController, EnviosController],
  providers: [PedidosService, AdminPedidosService],
})
export class PedidosModule {}
