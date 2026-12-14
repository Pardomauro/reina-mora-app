import { plainToInstance, Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsTimeZone,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsString()
  @Matches(/^mysql:\/\//, { message: 'DATABASE_URL debe empezar con mysql://' })
  DATABASE_URL: string;

  @IsString()
  @MinLength(32, { message: 'JWT_SECRET debe tener al menos 32 caracteres' })
  JWT_SECRET: string;

  @IsString()
  @IsNotEmpty()
  JWT_EXPIRES_IN: string = '8h';

  // Acepta "+54 9 11 1234-5678" y lo normaliza a "5491112345678" (formato que pide wa.me).
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/[\s+\-().]/g, '') : value))
  @Matches(/^\d{8,15}$/, {
    message: 'WHATSAPP_NUMBER debe tener entre 8 y 15 dígitos con código de país (ej. 5491112345678)',
  })
  WHATSAPP_NUMBER: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  /** Origen(es) permitidos por CORS. Varios separados por coma: "https://reinamora.com,https://www.reinamora.com" */
  @Transform(({ obj }: { obj: Record<string, unknown> }) =>
    typeof obj.FRONTEND_URL === 'string'
      ? obj.FRONTEND_URL.split(',').map((u) => u.trim().replace(/\/$/, '')).filter(Boolean)
      : obj.FRONTEND_URL,
  )
  @IsArray()
  @ArrayNotEmpty({ message: 'FRONTEND_URL es obligatoria' })
  @IsUrl({ require_tld: false }, { each: true, message: 'FRONTEND_URL debe ser una o más URLs separadas por coma' })
  FRONTEND_URL: string[];

  /** "true" si la API corre detrás de un proxy/balanceador (casi todos los hostings). */
  @IsOptional()
  // Se lee el valor original (obj): la conversión implícita haría Boolean("false") === true.
  @Transform(({ obj }: { obj: Record<string, unknown> }) => obj.TRUST_PROXY === true || obj.TRUST_PROXY === 'true')
  @IsBoolean()
  TRUST_PROXY: boolean = false;

  /** Zona horaria para agrupar ventas por día/semana/mes (ej. America/Argentina/Buenos_Aires). */
  @IsOptional()
  @IsTimeZone({ message: 'TZ debe ser una zona horaria válida (ej. America/Argentina/Buenos_Aires)' })
  TZ?: string;

  // Cloudinary: opcionales; sin ellas la subida de imágenes responde 503.
  @IsOptional() @IsString() CLOUDINARY_CLOUD_NAME?: string;
  @IsOptional() @IsString() CLOUDINARY_API_KEY?: string;
  @IsOptional() @IsString() CLOUDINARY_API_SECRET?: string;

  // Solo las usa el seed; opcionales para la API.
  @IsOptional() @IsString() ADMIN_EMAIL?: string;
  @IsOptional() @IsString() ADMIN_PASSWORD?: string;
  @IsOptional() @IsString() ADMIN_NOMBRE?: string;
}

/** Valida el .env al arrancar: si falta algo, la API no inicia. */
export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    const detalle = errors
      .flatMap((e) => Object.values(e.constraints ?? {}))
      .join('\n - ');
    throw new Error(`Configuración inválida en .env:\n - ${detalle}`);
  }
  return validated;
}
