import { toNumber } from '../common/utils/decimal.js';
import type { Prisma } from '../generated/prisma/client.js';

export const INCLUDE_PERDIDA = {
  producto: { select: { id: true, nombre: true, slug: true } },
  color: { select: { id: true, nombre: true } },
  admin: { select: { id: true, nombre: true } },
} satisfies Prisma.PerdidaInclude;

type PerdidaConRelaciones = Prisma.PerdidaGetPayload<{ include: typeof INCLUDE_PERDIDA }>;

export function toPerdida(p: PerdidaConRelaciones) {
  return {
    id: p.id,
    tipo: p.tipo,
    producto: p.producto,
    color: p.color,
    cantidad: p.cantidad,
    ajusteStock: p.ajusteStock,
    monto: toNumber(p.monto),
    descripcion: p.descripcion,
    fecha: p.fecha,
    registradaPor: p.admin,
    createdAt: p.createdAt,
  };
}
