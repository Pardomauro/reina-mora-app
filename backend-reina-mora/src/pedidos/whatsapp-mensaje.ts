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

  return [
    '¡Hola Reina Mora! Quiero encargar este pedido:',
    '',
    `*Pedido:* ${pedido.codigo}`,
    `*Nombre:* ${pedido.clienteNombre}`,
    `*Teléfono:* ${pedido.clienteTelefono ?? '-'}`,
    `*Dirección:* ${pedido.clienteDireccion ?? '-'}`,
    `*Email:* ${pedido.clienteEmail ?? '-'}`,
    '',
    '*Productos:*',
    ...lineasProductos,
    '',
    `*Total:* ${formatMonto(pedido.total.toNumber())}`,
  ].join('\n');
}

/** Link que abre WhatsApp con el mensaje ya escrito, dirigido al número de la tienda. */
export function armarLinkWhatsApp(numeroTienda: string, mensaje: string): string {
  return `https://wa.me/${numeroTienda}?text=${encodeURIComponent(mensaje)}`;
}
