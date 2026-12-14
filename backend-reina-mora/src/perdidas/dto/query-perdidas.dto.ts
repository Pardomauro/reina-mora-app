import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsPositive, Matches } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { TipoPerdida } from '../../generated/prisma/client.js';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** GET /admin/perdidas?tipo=ROTURA&productoId=3&desde=2026-12-01&hasta=2026-12-31 */
export class QueryPerdidasDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(TipoPerdida)
  tipo?: TipoPerdida;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  productoId?: number;

  /** Fecha de la pérdida desde (inclusive), formato YYYY-MM-DD */
  @IsOptional()
  @Matches(FECHA, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde?: string;

  /** Fecha de la pérdida hasta (inclusive), formato YYYY-MM-DD */
  @IsOptional()
  @Matches(FECHA, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta?: string;
}
