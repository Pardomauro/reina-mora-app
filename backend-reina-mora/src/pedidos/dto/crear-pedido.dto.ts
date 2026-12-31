import { Transform } from 'class-transformer';
import { IsEnum, IsString, IsUUID, Length, Matches, ValidateIf } from 'class-validator';
import { MetodoEnvio } from '../../generated/prisma/client.js';

export const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export const TELEFONO_REGEX = /^\+?[0-9\s()-]{6,30}$/;

/** Formulario "Encargar pedido" de la tienda. La dirección es opcional solo si retira personalmente. */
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

  @IsEnum(MetodoEnvio, { message: 'Elegí una forma de entrega' })
  metodoEnvio: MetodoEnvio;

  @Transform(trim)
  // Con retiro personal puede venir vacía; con envío es obligatoria.
  @ValidateIf((dto: CrearPedidoDto) => dto.metodoEnvio !== MetodoEnvio.RETIRO || Boolean(dto.direccion))
  @Length(5, 255, { message: 'Ingresá una dirección válida' })
  direccion?: string;
}
