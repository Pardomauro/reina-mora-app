/**
 * Utilidades de fechas en HORA LOCAL del servidor.
 * Las fechas se guardan en UTC, pero los filtros y agrupaciones se hacen en hora
 * local para que, por ejemplo, una venta de las 22 h no caiga en el día siguiente.
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" -> medianoche local de ese día. */
export const inicioDelDia = (fecha: string) => new Date(`${fecha}T00:00:00`);

/** Date -> "YYYY-MM-DD" en hora local. */
export const formatDia = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Date -> "YYYY-MM" en hora local. */
export const formatMes = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** Lunes (medianoche local) de la semana de la fecha. */
export function inicioDeSemana(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diasDesdeLunes = (r.getDay() + 6) % 7;
  r.setDate(r.getDate() - diasDesdeLunes);
  return r;
}

export const sumarDias = (d: Date, dias: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + dias);
  return r;
};

/** Filtro Prisma { gte, lt } a partir de "desde"/"hasta" inclusivos (YYYY-MM-DD). */
export function rangoFechas(desde?: string, hasta?: string): { gte?: Date; lt?: Date } | undefined {
  if (!desde && !hasta) return undefined;
  return {
    ...(desde && { gte: inicioDelDia(desde) }),
    ...(hasta && { lt: sumarDias(inicioDelDia(hasta), 1) }),
  };
}
