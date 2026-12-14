import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsPositive,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { DESCUENTO_MAX, DESCUENTO_MIN } from '../../common/utils/descuento.js';

export const MAX_PRODUCTOS_POR_OPERACION = 500;

/**
 * Alcance de la operación: una lista de productos O todos (`todos: true`), nunca los dos.
 * Esa regla se valida en el service.
 */
export class AlcanceDescuentoDto {
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_PRODUCTOS_POR_OPERACION)
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  productoIds?: number[];

  @IsOptional()
  @IsBoolean()
  todos?: boolean;
}

/** POST /admin/descuentos/aplicar */
export class AplicarDescuentoDto extends AlcanceDescuentoDto {
  /** Porcentaje entero, de 1 a 90. */
  @IsInt({ message: 'porcentaje debe ser un número entero' })
  @Min(DESCUENTO_MIN, { message: `porcentaje debe ser al menos ${DESCUENTO_MIN}` })
  @Max(DESCUENTO_MAX, { message: `porcentaje no puede superar ${DESCUENTO_MAX}` })
  porcentaje: number;

  /** Último día de la promo (inclusive), YYYY-MM-DD. Sin enviar = sin vencimiento. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta?: string;
}

/** POST /admin/descuentos/quitar */
export class QuitarDescuentoDto extends AlcanceDescuentoDto {}
