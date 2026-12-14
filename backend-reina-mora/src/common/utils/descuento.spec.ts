import { Prisma } from '../../generated/prisma/client.js';
import {
  aplicarDescuento,
  descuentoVigente,
  finDeDescuento,
  precioDeVenta,
  ultimoDiaDeDescuento,
} from './descuento.js';
import { formatDia } from './fechas.js';

const D = (n: number) => new Prisma.Decimal(n);

describe('descuentos', () => {
  it('aplicarDescuento redondea a 2 decimales', () => {
    expect(aplicarDescuento(D(30000), 20).toNumber()).toBe(24000);
    expect(aplicarDescuento(D(999.99), 15).toNumber()).toBe(849.99); // 849.9915
    expect(aplicarDescuento(D(10.01), 50).toNumber()).toBe(5.01); // 5.005 -> 5.01
  });

  it('finDeDescuento es el día siguiente (fin exclusivo) y ultimoDiaDeDescuento lo revierte', () => {
    const fin = finDeDescuento('2026-12-31');
    expect(formatDia(fin)).toBe('2027-01-01');
    expect(ultimoDiaDeDescuento(fin)).toBe('2026-12-31');
    expect(ultimoDiaDeDescuento(null)).toBeNull();
  });

  it('descuentoVigente: vale todo el último día y vence a las 00:00 del siguiente', () => {
    const p = { descuento: 20, descuentoHasta: finDeDescuento('2026-12-31') };
    expect(descuentoVigente(p, new Date(2026, 11, 31, 23, 59))).toBe(20);
    expect(descuentoVigente(p, new Date(2027, 0, 1, 0, 0))).toBeNull();
  });

  it('descuentoVigente: sin fecha no vence; sin % no hay descuento', () => {
    expect(descuentoVigente({ descuento: 10, descuentoHasta: null })).toBe(10);
    expect(descuentoVigente({ descuento: null, descuentoHasta: null })).toBeNull();
  });

  it('precioDeVenta devuelve lista y % solo con promo vigente', () => {
    const conPromo = precioDeVenta({ precio: D(15000), descuento: 10, descuentoHasta: null });
    expect(conPromo.precioFinal.toNumber()).toBe(13500);
    expect(conPromo.precioLista?.toNumber()).toBe(15000);
    expect(conPromo.descuento).toBe(10);

    const vencida = precioDeVenta(
      { precio: D(15000), descuento: 10, descuentoHasta: finDeDescuento('2026-01-01') },
      new Date(2026, 5, 1),
    );
    expect(vencida).toEqual({ precioFinal: D(15000), precioLista: null, descuento: null });
  });
});
