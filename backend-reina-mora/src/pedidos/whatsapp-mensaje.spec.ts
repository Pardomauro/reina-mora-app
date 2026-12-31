import { Prisma } from '../generated/prisma/client.js';
import { formatCodigoPedido } from './pedidos.helpers.js';
import type { PedidoConItems } from './pedidos.mapper.js';
import { armarLinkWhatsApp, armarMensajePedido, formatMonto } from './whatsapp-mensaje.js';

const D = (n: number) => new Prisma.Decimal(n);

describe('mensaje de WhatsApp', () => {
  it('formatMonto usa formato argentino', () => {
    expect(formatMonto(17000)).toBe('$17.000');
    expect(formatMonto(1500.5)).toBe('$1.500,50');
  });

  it('formatCodigoPedido', () => {
    expect(formatCodigoPedido(1)).toBe('RM-000001');
    expect(formatCodigoPedido(123456)).toBe('RM-123456');
  });

  it('arma el mensaje con datos del cliente, productos y total', () => {
    const pedido = {
      codigo: 'RM-000007',
      clienteNombre: 'Juana Pérez',
      clienteTelefono: '1155551234',
      clienteDireccion: null,
      metodoEnvio: null,
      costoEnvio: D(0),
      total: D(47001.5),
      items: [
        { nombreProducto: 'Almohadón', nombreColor: null, cantidad: 3, subtotal: D(45001.5), descuento: null },
        { nombreProducto: 'Vela', nombreColor: null, cantidad: 1, subtotal: D(2000), descuento: 20 },
        { nombreProducto: 'Repasador', nombreColor: 'Rojo', cantidad: 2, subtotal: D(0), descuento: null },
      ],
    } as unknown as PedidoConItems;

    const msg = armarMensajePedido(pedido);
    expect(msg).toContain('*Pedido:* RM-000007');
    expect(msg).toContain('*Dirección:* -');
    expect(msg).not.toContain('Email');
    expect(msg).toContain('• 3 x Almohadón — $45.001,50\n');
    expect(msg).toContain('• 1 x Vela — $2.000 (20 % off)');
    expect(msg).toContain('• 2 x Repasador (Rojo) — $0');
    expect(msg).toContain('*Total:* $47.001,50');
  });

  const conEnvio = (metodoEnvio: string, costo: number, direccion: string | null) =>
    ({
      codigo: 'RM-000008',
      clienteNombre: 'Juana Pérez',
      clienteTelefono: '1155551234',
      clienteDireccion: direccion,
      metodoEnvio,
      costoEnvio: D(costo),
      total: D(20000 + costo),
      items: [{ nombreProducto: 'Mantel', nombreColor: null, cantidad: 1, subtotal: D(20000), descuento: null }],
    }) as unknown as PedidoConItems;

  it('con envío muestra la opción, la dirección, el subtotal, el envío y el total con envío', () => {
    const msg = armarMensajePedido(conEnvio('DENTRO_CIRCUNVALACION', 6000, 'Bv. Oroño 1000'));
    expect(msg).toContain('*Entrega:* Envío dentro de circunvalación');
    expect(msg).toContain('*Dirección:* Bv. Oroño 1000');
    expect(msg).toContain('*Subtotal:* $20.000');
    expect(msg).toContain('*Envío:* $6.000');
    expect(msg).toContain('*Total:* $26.000');
  });

  it('con retiro no pide dirección y el envío es sin costo', () => {
    const msg = armarMensajePedido(conEnvio('RETIRO', 0, null));
    expect(msg).toContain('*Entrega:* Retiro personal (necesito la ubicación exacta para retirar)');
    expect(msg).not.toContain('*Dirección:*');
    expect(msg).toContain('*Envío:* sin costo');
    expect(msg).toContain('*Total:* $20.000');
  });

  it('el link codifica el texto para la URL', () => {
    expect(armarLinkWhatsApp('5491112345678', 'Hola & chau')).toBe(
      'https://wa.me/5491112345678?text=Hola%20%26%20chau',
    );
  });
});
