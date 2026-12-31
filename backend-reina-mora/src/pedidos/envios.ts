import { MetodoEnvio, Prisma } from '../generated/prisma/client.js';

export interface OpcionEnvio {
  metodo: MetodoEnvio;
  /** Texto corto para la tienda, el panel y el mensaje de WhatsApp. */
  nombre: string;
  /** Aclaración que ve el cliente al elegir. */
  detalle: string;
  costo: number;
}

/**
 * Opciones de entrega de la tienda. Única fuente de los precios:
 * la tienda los lee de GET /api/envios y el pedido los congela al crearse.
 * Para cambiar un precio, se modifica acá (y se vuelve a publicar el back).
 */
export const OPCIONES_ENVIO: readonly OpcionEnvio[] = [
  {
    metodo: MetodoEnvio.ZONA_NORTE,
    nombre: 'Envío a zona norte',
    detalle: 'Si sos de zona norte.',
    costo: 3000,
  },
  {
    metodo: MetodoEnvio.DENTRO_CIRCUNVALACION,
    nombre: 'Envío dentro de circunvalación',
    detalle: 'Si te encontrás dentro del anillo de circunvalación.',
    costo: 6000,
  },
  {
    metodo: MetodoEnvio.FUERA_CIRCUNVALACION,
    nombre: 'Envío fuera de circunvalación',
    detalle: 'Si te encontrás fuera del anillo de circunvalación.',
    costo: 9000,
  },
  {
    metodo: MetodoEnvio.RETIRO,
    nombre: 'Retiro personal',
    detalle: 'Te enviamos la ubicación exacta por WhatsApp.',
    costo: 0,
  },
];

export function opcionEnvio(metodo: MetodoEnvio): OpcionEnvio {
  const opcion = OPCIONES_ENVIO.find((o) => o.metodo === metodo);
  if (!opcion) throw new Error(`Método de envío desconocido: ${metodo}`);
  return opcion;
}

export const costoDeEnvio = (metodo: MetodoEnvio) => new Prisma.Decimal(opcionEnvio(metodo).costo);
