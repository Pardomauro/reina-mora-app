import { Module } from '@nestjs/common';
import { CarritoLimpiezaService } from './carrito-limpieza.service.js';
import { CarritoController } from './carrito.controller.js';
import { CarritoService } from './carrito.service.js';

@Module({
  controllers: [CarritoController],
  providers: [CarritoService, CarritoLimpiezaService],
})
export class CarritoModule {}
