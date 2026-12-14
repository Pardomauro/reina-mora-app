import { Transform, Type } from 'class-transformer';
import { IsISO8601, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { trim } from '../../pedidos/dto/crear-pedido.dto.js';
import { MAX_MONTO } from './crear-perdida.dto.js';

/**
 * Solo corrige datos descriptivos. Tipo, producto y cantidad no se editan porque
 * afectan el stock: para cambiarlos, borrar la pérdida y cargarla de nuevo.
 */
export class ActualizarPerdidaDto {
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

  @IsOptional()
  @IsISO8601()
  fecha?: string;
}
