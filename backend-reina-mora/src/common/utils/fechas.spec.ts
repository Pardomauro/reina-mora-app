import { formatDia, formatMes, inicioDeSemana, inicioDelDia, rangoFechas, sumarDias } from './fechas.js';

describe('utilidades de fechas (hora local)', () => {
  it('inicioDelDia y formatDia son inversos', () => {
    expect(formatDia(inicioDelDia('2026-11-10'))).toBe('2026-11-10');
  });

  it('una hora de la noche sigue siendo el mismo día local', () => {
    expect(formatDia(new Date(2026, 10, 10, 22, 30))).toBe('2026-11-10');
  });

  it('formatMes', () => {
    expect(formatMes(new Date(2026, 0, 31))).toBe('2026-01');
  });

  it('inicioDeSemana devuelve el lunes', () => {
    expect(formatDia(inicioDeSemana(new Date(2026, 10, 1)))).toBe('2026-10-26'); // domingo
    expect(formatDia(inicioDeSemana(new Date(2026, 10, 2)))).toBe('2026-11-02'); // lunes
    expect(formatDia(inicioDeSemana(new Date(2026, 10, 8)))).toBe('2026-11-02'); // domingo siguiente
  });

  it('sumarDias cruza meses y años', () => {
    expect(formatDia(sumarDias(inicioDelDia('2026-12-31'), 1))).toBe('2027-01-01');
  });

  it('rangoFechas: hasta es inclusivo (lt = día siguiente)', () => {
    const r = rangoFechas('2026-11-01', '2026-11-30');
    expect(formatDia(r!.gte!)).toBe('2026-11-01');
    expect(formatDia(r!.lt!)).toBe('2026-12-01');
    expect(rangoFechas()).toBeUndefined();
  });
});
