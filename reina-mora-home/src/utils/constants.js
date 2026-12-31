// Textos editables del sitio
export const SITE = {
  name: 'Reina Mora',
  tagline: 'Home & Deco',
  announcement: 'Encargá online y coordinamos el pago por WhatsApp',
  instagram: 'reinamorahome',
  instagramUrl: 'https://www.instagram.com/reinamorahome/',
}

export const PAGE_SIZE = 12

// Orden del catálogo (query `orden` de /productos)
export const PRODUCT_SORT_OPTIONS = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'precio_asc', label: 'Menor precio' },
  { value: 'precio_desc', label: 'Mayor precio' },
  { value: 'nombre', label: 'Nombre' },
]

// Carrito
export const CART_MAX_QTY = 99

// Forma de entrega "retiro personal": no pide dirección (precios y opciones vienen de GET /envios)
export const SHIPPING_PICKUP = 'RETIRO'

// Nombres para el panel admin (los mismos que devuelve GET /envios)
export const SHIPPING_METHOD = {
  ZONA_NORTE: 'Envío a zona norte',
  DENTRO_CIRCUNVALACION: 'Envío dentro de circunvalación',
  FUERA_CIRCUNVALACION: 'Envío fuera de circunvalación',
  RETIRO: 'Retiro personal',
}

// Colores de producto (README backend 4.5 y 7.2): mismo precio, stock por color
export const COLOR_MAX = 30
export const COLOR_NAME_MAX = 50
export const STOCK_MAX = 999_999

// Descuentos (README backend 4.4): porcentaje entero por producto
export const DISCOUNT_MIN = 1
export const DISCOUNT_MAX = 90
export const DISCOUNT_MAX_IDS = 500

// ─── Pedidos ────────────────────────────────────────────────

export const ORDER_STATUS = {
  PENDIENTE: { label: 'Pendiente' },
  CONFIRMADO: { label: 'Confirmado' },
  ENTREGADO: { label: 'Entregado' },
  CANCELADO: { label: 'Cancelado' },
}

/** Transiciones permitidas por el backend (README 4.3). */
export const ORDER_TRANSITIONS = {
  PENDIENTE: ['CONFIRMADO', 'CANCELADO'],
  CONFIRMADO: ['ENTREGADO', 'CANCELADO'],
  ENTREGADO: [],
  CANCELADO: [],
}

/**
 * Acciones de estado con sus textos (CONFIRMADO = pago recibido = venta).
 * Clave: "ESTADO_ACTUAL>ESTADO_NUEVO".
 */
export const ORDER_ACTIONS = {
  'PENDIENTE>CONFIRMADO': {
    label: 'Pago recibido',
    title: 'Registrar pago',
    message: 'El pedido se registra como venta: se descuenta el stock y la ganancia se suma a las estadísticas.',
    confirmLabel: 'Registrar venta',
    primary: true,
  },
  'PENDIENTE>CANCELADO': {
    label: 'No se concretó',
    title: 'Pedido no concretado',
    message: 'El pedido se cancela y no se modifica el stock. Esta acción no se puede deshacer.',
    confirmLabel: 'Cancelar pedido',
  },
  'CONFIRMADO>ENTREGADO': {
    label: 'Entregado',
    title: 'Marcar como entregado',
    message: 'El pedido pasa a entregado y sigue contando como venta. Es un estado final.',
    confirmLabel: 'Marcar entregado',
    primary: true,
  },
  'CONFIRMADO>CANCELADO': {
    label: 'Anular venta',
    title: 'Anular venta',
    message: 'Se devuelve el stock y la venta deja de contar en las estadísticas. Esta acción no se puede deshacer.',
    confirmLabel: 'Anular venta',
  },
}

/** Acciones disponibles para un estado: [{ to, label, title, message, confirmLabel, primary }] */
export function getOrderActions(estado) {
  return (ORDER_TRANSITIONS[estado] ?? []).map((to) => ({ to, ...ORDER_ACTIONS[`${estado}>${to}`] }))
}

export const ORDER_ORIGIN = {
  WEB: { label: 'Web' },
  MANUAL: { label: 'Manual' },
}

// ─── Pérdidas ───────────────────────────────────────────────

/**
 * Reglas por tipo (README 4.4):
 * - product: 'required' | 'optional' | 'none'
 * - monto: 'required' | 'optional'
 */
export const LOSS_TYPES = {
  ROTURA: { label: 'Rotura', product: 'required', monto: 'optional', descripcionRequired: false, restock: false },
  ROBO: { label: 'Robo', product: 'required', monto: 'optional', descripcionRequired: false, restock: false },
  DEVOLUCION: { label: 'Devolución', product: 'optional', monto: 'required', descripcionRequired: false, restock: true },
  GASTO: { label: 'Gasto', product: 'none', monto: 'required', descripcionRequired: true, restock: false },
  OTRO: { label: 'Otro', product: 'none', monto: 'required', descripcionRequired: true, restock: false },
}

// ─── Estadísticas ───────────────────────────────────────────

export const STATS_GROUPING = [
  { value: 'dia', label: 'Día' },
  { value: 'semana', label: 'Semana' },
  { value: 'mes', label: 'Mes' },
]
