import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CrearPedidoDto } from './crear-pedido.dto.js';

const base = {
  cartToken: '6f1c2a1e-1b2c-4d3e-8f90-123456789abc',
  nombreApellido: 'Juana Pérez',
  telefono: '1155551234',
};

const errores = async (datos: object) => {
  const result = await validate(plainToInstance(CrearPedidoDto, { ...base, ...datos }));
  return result.map((e) => e.property);
};

describe('CrearPedidoDto · entrega', () => {
  it('exige elegir una forma de entrega válida', async () => {
    expect(await errores({ direccion: 'Bv. Oroño 1000' })).toContain('metodoEnvio');
    expect(await errores({ metodoEnvio: 'A_DOMICILIO', direccion: 'Bv. Oroño 1000' })).toContain('metodoEnvio');
  });

  it('con envío la dirección es obligatoria', async () => {
    expect(await errores({ metodoEnvio: 'ZONA_NORTE' })).toEqual(['direccion']);
    expect(await errores({ metodoEnvio: 'ZONA_NORTE', direccion: '   ' })).toEqual(['direccion']);
    expect(await errores({ metodoEnvio: 'ZONA_NORTE', direccion: 'Bv. Oroño 1000' })).toEqual([]);
  });

  it('con retiro la dirección es opcional', async () => {
    expect(await errores({ metodoEnvio: 'RETIRO' })).toEqual([]);
    expect(await errores({ metodoEnvio: 'RETIRO', direccion: '' })).toEqual([]);
  });
});
