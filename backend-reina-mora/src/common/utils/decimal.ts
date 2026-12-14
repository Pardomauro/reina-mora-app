import type { Prisma } from '../../generated/prisma/client.js';

/** Convierte un Decimal de Prisma a number para la respuesta JSON. */
export function toNumber(value: Prisma.Decimal): number;
export function toNumber(value: Prisma.Decimal | null): number | null;
export function toNumber(value: Prisma.Decimal | null): number | null {
  return value === null ? null : value.toNumber();
}
