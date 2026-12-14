import { Module } from '@nestjs/common';
import { AdminCategoriasController } from './admin-categorias.controller.js';
import { CategoriasController } from './categorias.controller.js';
import { CategoriasService } from './categorias.service.js';

@Module({
  controllers: [CategoriasController, AdminCategoriasController],
  providers: [CategoriasService],
  exports: [CategoriasService],
})
export class CategoriasModule {}
