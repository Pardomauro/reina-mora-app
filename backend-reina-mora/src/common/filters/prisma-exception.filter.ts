import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';

/**
 * Red de seguridad para errores de Prisma que no manejó el service:
 * los traduce a respuestas HTTP en lugar de un 500 genérico.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    const map: Record<string, { status: number; message: string }> = {
      P2002: { status: HttpStatus.CONFLICT, message: 'El registro ya existe' },
      P2003: { status: HttpStatus.CONFLICT, message: 'El registro está relacionado con otros datos' },
      P2025: { status: HttpStatus.NOT_FOUND, message: 'Registro no encontrado' },
    };

    const known = map[exception.code];
    if (!known) {
      this.logger.error(`Prisma ${exception.code}: ${exception.message}`);
    }
    const { status, message } = known ?? {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Error interno',
    };

    response.status(status).json({ statusCode: status, message });
  }
}
