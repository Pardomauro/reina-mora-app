import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsPositive, Max, Min } from 'class-validator';

export const MAX_CANTIDAD_POR_ITEM = 99;

export class AgregarItemDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  productoId: number;

  /** Obligatorio si el producto se vende por color; prohibido si no. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  colorId?: number;

  /** Cantidad a sumar (si el producto ya estaba en el carrito, se acumula). */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_CANTIDAD_POR_ITEM)
  cantidad: number;
}
