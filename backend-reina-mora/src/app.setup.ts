import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

/**
 * Configuración global de la app. Se usa en main.ts y en los tests e2e,
 * así los tests prueban exactamente lo mismo que corre en producción.
 */
export function configureApp(app: NestExpressApplication) {
  const config = app.get(ConfigService);

  // Las estadísticas agrupan por día en hora local: se fija la zona del negocio aunque el
  // servidor esté en UTC. Node aplica el cambio de process.env.TZ en tiempo de ejecución.
  const tz = config.get<string>('TZ');
  if (tz) process.env.TZ = tz;

  // Detrás de un proxy (Nginx, Render, Railway...) para que el rate limit use la IP real del cliente.
  if (config.get<boolean>('TRUST_PROXY')) app.set('trust proxy', 1);

  app.use(helmet()); // encabezados de seguridad HTTP; también oculta "X-Powered-By: Express"
  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.getOrThrow<string[]>('FRONTEND_URL') });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // descarta campos que no están en el DTO
      forbidNonWhitelisted: true, // y responde 400 si los mandan
      transform: true,
    }),
  );
  app.enableShutdownHooks();
  return app;
}
