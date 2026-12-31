import { MetodoEnvio } from '../generated/prisma/client.js';
import { costoDeEnvio, OPCIONES_ENVIO } from './envios.js';

describe('opciones de envío', () => {
  it('tiene una opción por cada método, con los precios acordados', () => {
    expect(OPCIONES_ENVIO.map((o) => o.metodo).sort()).toEqual(Object.values(MetodoEnvio).sort());
    expect(costoDeEnvio(MetodoEnvio.ZONA_NORTE).toNumber()).toBe(3000);
    expect(costoDeEnvio(MetodoEnvio.DENTRO_CIRCUNVALACION).toNumber()).toBe(6000);
    expect(costoDeEnvio(MetodoEnvio.FUERA_CIRCUNVALACION).toNumber()).toBe(9000);
    expect(costoDeEnvio(MetodoEnvio.RETIRO).toNumber()).toBe(0);
  });
});
