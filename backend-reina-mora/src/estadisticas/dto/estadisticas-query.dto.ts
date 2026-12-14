import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Rango inclusivo. Por defecto: desde el 1° del mes actual hasta hoy. */
export class RangoFechasDto {
  @IsOptional()
  @Matches(FECHA, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde?: string;

  @IsOptional()
  @Matches(FECHA, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta?: string;
}

export const AGRUPACIONES = ['dia', 'semana', 'mes'] as const;
export type Agrupacion = (typeof AGRUPACIONES)[number];

/** GET /admin/estadisticas/evolucion?agrupacion=mes&desde=2026-01-01&hasta=2026-12-31 */
export class EvolucionQueryDto extends RangoFechasDto {
  @IsOptional()
  @IsIn(AGRUPACIONES)
  agrupacion: Agrupacion = 'dia';
}

/** GET /admin/estadisticas/productos-mas-vendidos?limit=10 */
export class TopProductosQueryDto extends RangoFechasDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}

/** GET /admin/estadisticas/stock-bajo?umbral=3 */
export class StockBajoQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  umbral: number = 3;
}
