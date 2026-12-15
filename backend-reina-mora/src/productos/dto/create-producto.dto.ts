import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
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

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const MONTO_MAXIMO = 99_999_999.99; // límite de Decimal(10,2)
export const MAX_COLORES = 30;
export const MAX_STOCK = 999_999;

/** Un color del producto. Con `id` se edita uno existente; sin `id` se crea (o se reactiva uno con ese nombre). */
export class ColorProductoDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  id?: number;

  @Transform(trim)
  @IsString()
  @Length(1, 50, { message: 'El nombre del color debe tener entre 1 y 50 caracteres' })
  nombre: string;

  /** Muestra del color en formato #RRGGBB (opcional). */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() || undefined : value))
  @Matches(/^#[0-9A-F]{6}$/, { message: 'El color debe tener el formato #RRGGBB' })
  hex?: string;

  @Type(() => Number)
  @IsInt({ message: 'El stock de cada color debe ser un número entero' })
  @Min(0, { message: 'El stock de un color no puede ser negativo' })
  @Max(MAX_STOCK)
  stock: number;
}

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

  /** Se ignora si el producto queda con colores: el stock pasa a ser la suma de los colores. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_STOCK)
  stock?: number;

  @IsOptional()
  @IsBoolean()
  destacado?: boolean;

  /**
   * Lista COMPLETA de colores. Sin enviar = no se tocan; `[]` = el producto deja de venderse por color.
   * Los colores que no vengan en la lista se quitan.
   */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_COLORES, { message: `Máximo ${MAX_COLORES} colores por producto` })
  @ValidateNested({ each: true })
  @Type(() => ColorProductoDto)
  colores?: ColorProductoDto[];
}
