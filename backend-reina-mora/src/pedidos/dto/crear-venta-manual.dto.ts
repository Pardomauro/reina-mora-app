import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { TELEFONO_REGEX, trim } from './crear-pedido.dto.js';

export class ItemVentaManualDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  productoId: number;

  /** Obligatorio si el producto se vende por color. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  colorId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(999)
  cantidad: number;

  /** Opcional: precio especial (descuento). Si no se envía, usa el precio actual. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99_999_999.99)
  precioUnitario?: number;
}

/** Venta registrada por el admin (ej. venta presencial). Queda CONFIRMADA. */
export class CrearVentaManualDto {
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  clienteNombre: string;

  @IsOptional()
  @Transform(trim)
  @Matches(TELEFONO_REGEX, { message: 'Teléfono inválido' })
  clienteTelefono?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  clienteDireccion?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(150)
  clienteEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notas?: string;

  /** Fecha de la venta (para cargar ventas pasadas). Por defecto: ahora. */
  @IsOptional()
  @IsISO8601()
  fecha?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'La venta debe tener al menos un producto' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ItemVentaManualDto)
  items: ItemVentaManualDto[];
}
