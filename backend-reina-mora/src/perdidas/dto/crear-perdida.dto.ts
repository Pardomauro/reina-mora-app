import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoPerdida } from '../../generated/prisma/client.js';
import { trim } from '../../pedidos/dto/crear-pedido.dto.js';

export const MAX_MONTO = 99_999_999.99;

/**
 * Reglas por tipo (validadas en el service):
 * - ROTURA / ROBO : productoId + cantidad obligatorios; descuenta stock.
 *                   monto opcional (por defecto cantidad × costo, o × precio si no hay costo).
 * - DEVOLUCION    : monto obligatorio (dinero devuelto). productoId + cantidad opcionales;
 *                   con reponerStock=true la mercadería vuelve al stock.
 * - GASTO / OTRO  : sin producto; monto y descripción obligatorios.
 */
export class CrearPerdidaDto {
  @IsEnum(TipoPerdida)
  tipo: TipoPerdida;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  productoId?: number;

  /** Si el producto se vende por color: obligatorio cuando la pérdida mueve stock. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  colorId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999)
  cantidad?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MAX_MONTO)
  monto?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  descripcion?: string;

  /** Fecha de la pérdida (para cargar pérdidas pasadas). Por defecto: ahora. */
  @IsOptional()
  @IsISO8601()
  fecha?: string;

  /** Solo DEVOLUCION: si la mercadería devuelta vuelve a estar a la venta. */
  @IsOptional()
  @IsBoolean()
  reponerStock?: boolean;
}
