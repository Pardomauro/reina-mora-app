import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateProductoDto } from './create-producto.dto.js';

export class UpdateProductoDto extends PartialType(CreateProductoDto) {
  /** Permite reactivar un producto desactivado. */
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
