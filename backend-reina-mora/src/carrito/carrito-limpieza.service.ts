import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service.js';

export const DIAS_CARRITO_ABANDONADO = 30;

/** Borra todos los días los carritos sin actividad (sus items se borran en cascada). */
@Injectable()
export class CarritoLimpiezaService {
  private readonly logger = new Logger(CarritoLimpiezaService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async limpiarAbandonados() {
    const limite = new Date(Date.now() - DIAS_CARRITO_ABANDONADO * 24 * 60 * 60 * 1000);
    const { count } = await this.prisma.carrito.deleteMany({ where: { updatedAt: { lt: limite } } });
    if (count > 0) this.logger.log(`Se borraron ${count} carritos abandonados`);
  }
}
