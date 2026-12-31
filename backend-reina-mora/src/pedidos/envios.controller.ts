import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator.js';
import { OPCIONES_ENVIO } from './envios.js';

/** Opciones de entrega con su precio, para el formulario "Tu pedido" de la tienda. */
@Public()
@Controller('envios')
export class EnviosController {
  @Get()
  listar() {
    return OPCIONES_ENVIO;
  }
}
