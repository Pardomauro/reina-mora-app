import { Module } from '@nestjs/common';
import { DescuentosController } from './descuentos.controller.js';
import { DescuentosService } from './descuentos.service.js';

@Module({
  controllers: [DescuentosController],
  providers: [DescuentosService],
})
export class DescuentosModule {}
