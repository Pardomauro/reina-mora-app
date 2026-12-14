import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  /** Health check: el hosting o el frontend pueden consultarlo para saber si la API está viva. */
  estado() {
    return { servicio: 'reina-mora-api', estado: 'ok', fecha: new Date().toISOString() };
  }
}
