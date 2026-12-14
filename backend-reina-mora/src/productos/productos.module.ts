import { Module } from '@nestjs/common';
import { AdminProductosController } from './admin-productos.controller.js';
import { ProductoImagenesService } from './producto-imagenes.service.js';
import { ProductosController } from './productos.controller.js';
import { ProductosService } from './productos.service.js';

@Module({
  controllers: [ProductosController, AdminProductosController],
  providers: [ProductosService, ProductoImagenesService],
  exports: [ProductosService],
})
export class ProductosModule {}
