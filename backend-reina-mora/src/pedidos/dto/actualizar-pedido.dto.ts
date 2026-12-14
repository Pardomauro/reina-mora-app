import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { TELEFONO_REGEX, trim } from './crear-pedido.dto.js';

/** Corrección de datos del cliente y notas internas (no cambia items ni estado). */
export class ActualizarPedidoDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  clienteNombre?: string;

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
}
