import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { MAX_CANTIDAD_POR_ITEM } from './agregar-item.dto.js';

export class ActualizarItemDto {
  /** Cantidad final del producto en el carrito. */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_CANTIDAD_POR_ITEM)
  cantidad: number;
}
