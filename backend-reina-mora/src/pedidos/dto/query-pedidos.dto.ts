import { IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { EstadoPedido, OrigenPedido } from '../../generated/prisma/client.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** GET /admin/pedidos?estado=PENDIENTE&desde=2026-12-01&hasta=2026-12-31&buscar=RM-0001 */
export class QueryPedidosDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(EstadoPedido)
  estado?: EstadoPedido;

  @IsOptional()
  @IsEnum(OrigenPedido)
  origen?: OrigenPedido;

  /** Fecha de creación desde (inclusive), formato YYYY-MM-DD */
  @IsOptional()
  @Matches(FECHA, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde?: string;

  /** Fecha de creación hasta (inclusive), formato YYYY-MM-DD */
  @IsOptional()
  @Matches(FECHA, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta?: string;

  /** Busca por código, nombre o teléfono del cliente */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  buscar?: string;
}
