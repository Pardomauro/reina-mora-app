import { Module } from '@nestjs/common';
import { PerdidasController } from './perdidas.controller.js';
import { PerdidasService } from './perdidas.service.js';

@Module({
  controllers: [PerdidasController],
  providers: [PerdidasService],
})
export class PerdidasModule {}
