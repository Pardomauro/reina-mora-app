import { BadRequestException } from '@nestjs/common';
import { assertValidImages, MAX_IMAGE_SIZE_BYTES } from './image-file.validator.js';

const archivo = (bytes: number[], extra: Partial<Express.Multer.File> = {}) => {
  const buffer = Buffer.concat([Buffer.from(bytes), Buffer.alloc(16)]);
  return { originalname: 'foto', size: buffer.length, buffer, ...extra } as Express.Multer.File;
};

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG = [0xff, 0xd8, 0xff, 0xe0];
const WEBP = [...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP')];

describe('assertValidImages', () => {
  it('acepta JPG, PNG y WEBP por su contenido real', () => {
    expect(assertValidImages([archivo(PNG), archivo(JPG), archivo(WEBP)])).toHaveLength(3);
  });

  it('rechaza un archivo que no es imagen aunque diga image/png', () => {
    expect(() => assertValidImages([archivo([...Buffer.from('<?php echo 1;')], { mimetype: 'image/png' })])).toThrow(
      BadRequestException,
    );
  });

  it('rechaza archivos de más de 5 MB', () => {
    expect(() => assertValidImages([archivo(PNG, { size: MAX_IMAGE_SIZE_BYTES + 1 })])).toThrow(/5 MB/);
  });

  it('exige al menos una imagen', () => {
    expect(() => assertValidImages([])).toThrow(/al menos una imagen/);
    expect(() => assertValidImages(undefined)).toThrow(BadRequestException);
  });
});
