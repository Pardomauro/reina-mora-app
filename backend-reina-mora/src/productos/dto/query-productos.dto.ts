import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { ToBoolean } from '../../common/transformers/to-boolean.js';

export const ORDENES_PRODUCTO = ['recientes', 'precio_asc', 'precio_desc', 'nombre'] as const;
export type OrdenProducto = (typeof ORDENES_PRODUCTO)[number];

/** Filtros de la tienda: GET /productos */
export class QueryProductosDto extends PaginationQueryDto {
  /** slug de la categoría */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  categoria?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  buscar?: string;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  destacado?: boolean;

  @IsOptional()
  @IsIn(ORDENES_PRODUCTO)
  orden: OrdenProducto = 'recientes';
}

/** Filtros del panel admin: GET /admin/productos */
export class AdminQueryProductosDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  categoriaId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  buscar?: string;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  destacado?: boolean;

  /** true = solo productos con stock 0 */
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  sinStock?: boolean;

  /** true = solo productos con descuento cargado (vigente o vencido) */
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  conDescuento?: boolean;

  @IsOptional()
  @IsIn(ORDENES_PRODUCTO)
  orden: OrdenProducto = 'recientes';
}
