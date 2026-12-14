import { BadRequestException } from '@nestjs/common';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMAGES_PER_UPLOAD = 5;

/** Opciones de multer: el archivo queda en memoria (nunca en disco) y con tope de tamaño. */
export const imageUploadOptions = {
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES, files: MAX_IMAGES_PER_UPLOAD },
};

/**
 * Verifica el contenido real del archivo (firma/"magic bytes"), no solo el
 * mimetype que manda el navegador, que se puede falsificar.
 */
function detectImageType(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

export function assertValidImages(files: Express.Multer.File[] | undefined): Express.Multer.File[] {
  if (!files || files.length === 0) {
    throw new BadRequestException('Debe enviar al menos una imagen');
  }
  for (const file of files) {
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestException(`"${file.originalname}" supera los 5 MB`);
    }
    if (!detectImageType(file.buffer)) {
      throw new BadRequestException(`"${file.originalname}" no es una imagen JPG, PNG o WEBP válida`);
    }
  }
  return files;
}
