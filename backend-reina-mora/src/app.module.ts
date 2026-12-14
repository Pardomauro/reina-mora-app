import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { CarritoModule } from './carrito/carrito.module.js';
import { CategoriasModule } from './categorias/categorias.module.js';
import { CloudinaryModule } from './cloudinary/cloudinary.module.js';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter.js';
import { validateEnv } from './config/env.validation.js';
import { DescuentosModule } from './descuentos/descuentos.module.js';
import { EstadisticasModule } from './estadisticas/estadisticas.module.js';
import { PedidosModule } from './pedidos/pedidos.module.js';
import { PerdidasModule } from './perdidas/perdidas.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProductosModule } from './productos/productos.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Límite general: 100 requests por minuto por IP (el login tiene uno más estricto).
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
    ScheduleModule.forRoot(), // tareas programadas (limpieza de carritos)
    PrismaModule,
    CloudinaryModule,
    AuthModule,
    CategoriasModule,
    ProductosModule,
    DescuentosModule,
    CarritoModule,
    PedidosModule,
    PerdidasModule,
    EstadisticasModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
