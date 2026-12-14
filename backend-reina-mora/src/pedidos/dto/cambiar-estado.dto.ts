import { IsEnum } from 'class-validator';
import { EstadoPedido } from '../../generated/prisma/client.js';

export class CambiarEstadoDto {
  @IsEnum(EstadoPedido, {
    message: `estado debe ser uno de: ${Object.values(EstadoPedido).join(', ')}`,
  })
  estado: EstadoPedido;
}
