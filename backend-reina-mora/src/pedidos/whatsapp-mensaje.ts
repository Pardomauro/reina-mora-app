import { MetodoEnvio } from '../generated/prisma/client.js';
import { opcionEnvio } from './envios.js';
import { nombreConColor } from './pedidos.helpers.js';
import type { PedidoConItems } from './pedidos.mapper.js';

/** 17000 -> "$17.000" · 1500.5 -> "$1.500,50" */
export function formatMonto(valor: number): string {
  const tieneDecimales = valor % 1 !== 0;
  return (
    '$' +
    valor.toLocaleString('es-AR', {
      minimumFractionDigits: tieneDecimales ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

export function armarMensajePedido(pedido: PedidoConItems): string {
  const lineasProductos = pedido.items.map(
    (i) =>
      `• ${i.cantidad} x ${nombreConColor(i.nombreProducto, i.nombreColor)} — ${formatMonto(i.subtotal.toNumber())}` +
      (i.descuento ? ` (${i.descuento} % off)` : ''),
  );

  const envio = pedido.metodoEnvio ? opcionEnvio(pedido.metodoEnvio) : null;
  const costoEnvio = pedido.costoEnvio.toNumber();
  const retira = envio?.metodo === MetodoEnvio.RETIRO;

  // Con retiro no hace falta dirección: el cliente pide la ubicación para pasar a buscarlo.
  const lineasEntrega = !envio
    ? [`*Dirección:* ${pedido.clienteDireccion ?? '-'}`]
    : retira
      ? [`*Entrega:* ${envio.nombre} (necesito la ubicación exacta para retirar)`]
      : [`*Entrega:* ${envio.nombre}`, `*Dirección:* ${pedido.clienteDireccion ?? '-'}`];

  const lineasTotales = envio
    ? [
        `*Subtotal:* ${formatMonto(pedido.total.sub(pedido.costoEnvio).toNumber())}`,
        `*Envío:* ${costoEnvio > 0 ? formatMonto(costoEnvio) : 'sin costo'}`,
        `*Total:* ${formatMonto(pedido.total.toNumber())}`,
      ]
    : [`*Total:* ${formatMonto(pedido.total.toNumber())}`];

  return [
    '¡Hola Reina Mora! Quiero encargar este pedido:',
    '',
    `*Pedido:* ${pedido.codigo}`,
    `*Nombre:* ${pedido.clienteNombre}`,
    `*Teléfono:* ${pedido.clienteTelefono ?? '-'}`,
    ...lineasEntrega,
    '',
    '*Productos:*',
    ...lineasProductos,
    '',
    ...lineasTotales,
  ].join('\n');
}

/** Link que abre WhatsApp con el mensaje ya escrito, dirigido al número de la tienda. */
export function armarLinkWhatsApp(numeroTienda: string, mensaje: string): string {
  return `https://wa.me/${numeroTienda}?text=${encodeURIComponent(mensaje)}`;
}
