import { BadRequestException } from '@nestjs/common';
import { elegirColor, nombreConColor } from '../pedidos/pedidos.helpers.js';
import { claveColor, planificarColores, type ColorExistente } from './producto-colores.js';

const existentes: ColorExistente[] = [
  { id: 1, nombre: 'Rojo', activo: true },
  { id: 2, nombre: 'Azul', activo: true },
  { id: 3, nombre: 'Verde', activo: false }, // quitado antes, con historial
];

describe('colores de producto', () => {
  it('claveColor ignora mayúsculas, tildes y espacios', () => {
    expect(claveColor('  Rójo ')).toBe('rojo');
    expect(claveColor('AZUL')).toBe(claveColor('azul'));
  });

  it('edita por id, crea los nuevos y quita los que no vienen', () => {
    const plan = planificarColores(existentes, [
      { id: 1, nombre: 'Rojo oscuro', stock: 4 },
      { nombre: 'Blanco', hex: '#FFFFFF', stock: 2 },
    ]);
    expect(plan.guardar).toEqual([
      { id: 1, nombre: 'Rojo oscuro', hex: null, stock: 4, orden: 0 },
      { id: undefined, nombre: 'Blanco', hex: '#FFFFFF', stock: 2, orden: 1 },
    ]);
    expect(plan.quitar).toEqual([2]);
  });

  it('un nombre sin id reutiliza el color existente, aunque esté desactivado', () => {
    const plan = planificarColores(existentes, [
      { nombre: 'rojo', stock: 1 },
      { nombre: 'Verde', stock: 5 },
    ]);
    expect(plan.guardar.map((c) => c.id)).toEqual([1, 3]);
    expect(plan.quitar).toEqual([2]);
  });

  it('lista vacía quita todos los activos', () => {
    expect(planificarColores(existentes, []).quitar).toEqual([1, 2]);
  });

  it('rechaza nombres repetidos, ids ajenos y renombrar a un nombre ocupado', () => {
    expect(() =>
      planificarColores(existentes, [
        { nombre: 'Gris', stock: 1 },
        { nombre: 'gris', stock: 1 },
      ]),
    ).toThrow(BadRequestException);
    expect(() => planificarColores(existentes, [{ id: 99, nombre: 'Gris', stock: 1 }])).toThrow(
      'no pertenece',
    );
    expect(() => planificarColores(existentes, [{ id: 2, nombre: 'Rojo', stock: 1 }])).toThrow(
      'Ya existe otro color',
    );
  });

  it('elegirColor exige color solo si el producto tiene colores', () => {
    const colores = [{ id: 1 }, { id: 2 }];
    expect(elegirColor('Repasador', colores, 2)).toEqual({ id: 2 });
    expect(() => elegirColor('Repasador', colores, undefined)).toThrow('Elegí un color');
    expect(() => elegirColor('Repasador', colores, 5)).toThrow('no está disponible');
    expect(elegirColor('Vela', [], undefined)).toBeNull();
    expect(() => elegirColor('Vela', [], 1)).toThrow('no se vende por color');
  });

  it('nombreConColor', () => {
    expect(nombreConColor('Repasador', 'Rojo')).toBe('Repasador (Rojo)');
    expect(nombreConColor('Vela', null)).toBe('Vela');
  });
});
