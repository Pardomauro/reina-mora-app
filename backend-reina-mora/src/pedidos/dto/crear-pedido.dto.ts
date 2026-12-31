import { Transform } from 'class-transformer';
import { IsString, IsUUID, Length, Matches } from 'class-validator';

export const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export const TELEFONO_REGEX = /^\+?[0-9\s()-]{6,30}$/;

/** Formulario "Encargar pedido" de la tienda: todos los datos son obligatorios. */
export class CrearPedidoDto {
  @IsUUID('4', { message: 'cartToken inválido' })
  cartToken: string;

  @Transform(trim)
  @IsString()
  @Length(3, 150, { message: 'Ingresá nombre y apellido' })
  nombreApellido: string;

  @Transform(trim)
  @Matches(TELEFONO_REGEX, { message: 'Teléfono inválido' })
  telefono: string;

  @Transform(trim)
  @IsString()
  @Length(5, 255, { message: 'Ingresá una dirección válida' })
  direccion: string;
}
