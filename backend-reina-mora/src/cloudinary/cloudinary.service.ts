import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';

export type CarpetaImagen = 'productos' | 'categorias';

export interface ImagenSubida {
  url: string;
  publicId: string;
}

const CARPETA_RAIZ = 'reina-mora';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly configurado: boolean;

  constructor(config: ConfigService) {
    const cloudName = config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = config.get<string>('CLOUDINARY_API_SECRET');

    this.configurado = Boolean(cloudName && apiKey && apiSecret);
    if (this.configurado) {
      cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
    } else {
      this.logger.warn('Cloudinary no está configurado: la subida de imágenes estará deshabilitada.');
    }
  }

  private asegurarConfigurado() {
    if (!this.configurado) {
      throw new ServiceUnavailableException(
        'La carga de imágenes no está disponible: faltan las credenciales de Cloudinary en el .env',
      );
    }
  }

  /** Sube un archivo en memoria a Cloudinary y devuelve su URL y publicId. */
  async subir(file: Express.Multer.File, carpeta: CarpetaImagen): Promise<ImagenSubida> {
    this.asegurarConfigurado();
    try {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            { folder: `${CARPETA_RAIZ}/${carpeta}`, resource_type: 'image' },
            (error, response) => (error || !response ? reject(error) : resolve(response)),
          )
          .end(file.buffer);
      });
      return { url: result.secure_url, publicId: result.public_id };
    } catch (error) {
      this.logger.error(`Error subiendo "${file.originalname}" a Cloudinary`, error as Error);
      throw new BadGatewayException('No se pudo subir la imagen. Intente nuevamente.');
    }
  }

  /** Sube varias; si alguna falla, borra las que sí se subieron y relanza el error. */
  async subirVarias(files: Express.Multer.File[], carpeta: CarpetaImagen): Promise<ImagenSubida[]> {
    const resultados = await Promise.allSettled(files.map((f) => this.subir(f, carpeta)));
    const subidas = resultados
      .filter((r): r is PromiseFulfilledResult<ImagenSubida> => r.status === 'fulfilled')
      .map((r) => r.value);
    const fallo = resultados.find((r): r is PromiseRejectedResult => r.status === 'rejected');

    if (fallo) {
      await this.eliminarVarias(subidas.map((s) => s.publicId));
      throw fallo.reason;
    }
    return subidas;
  }

  /** Borra una imagen. No lanza error: si falla, lo registra (la imagen queda huérfana). */
  async eliminar(publicId: string): Promise<void> {
    if (!this.configurado) return;
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    } catch (error) {
      this.logger.warn(`No se pudo borrar "${publicId}" de Cloudinary: ${(error as Error).message}`);
    }
  }

  async eliminarVarias(publicIds: string[]): Promise<void> {
    await Promise.all(publicIds.map((id) => this.eliminar(id)));
  }
}
