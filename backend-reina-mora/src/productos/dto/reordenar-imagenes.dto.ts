import { ArrayNotEmpty, ArrayUnique, IsArray, IsInt } from 'class-validator';

/** Ids de TODAS las imágenes del producto, en el orden deseado (la primera es la principal). */
export class ReordenarImagenesDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsInt({ each: true })
  imagenIds: number[];
}
