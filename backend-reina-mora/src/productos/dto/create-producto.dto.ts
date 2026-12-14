import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const MONTO_MAXIMO = 99_999_999.99; // límite de Decimal(10,2)

export class CreateProductoDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  categoriaId: number;

  @Transform(trim)
  @IsString()
  @Length(2, 150, { message: 'El nombre debe tener entre 2 y 150 caracteres' })
  nombre: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  descripcion?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe ser un número con hasta 2 decimales' })
  @Min(0)
  @Max(MONTO_MAXIMO)
  precio: number;

  /** Costo de compra/fabricación: solo lo ve el admin, sirve para calcular ganancia. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El costo debe ser un número con hasta 2 decimales' })
  @Min(0)
  @Max(MONTO_MAXIMO)
  costo?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock?: number;

  @IsOptional()
  @IsBoolean()
  destacado?: boolean;
}
