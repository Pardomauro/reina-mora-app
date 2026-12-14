import { adminApi } from './apiClient'

const BASE = '/admin/pedidos'

export const adminOrdersService = {
  /**
   * Listado paginado (más nuevos primero).
   * @param {{estado?, origen?, desde?, hasta?, buscar?, page?, limit?}} params
   */
  list: (params, options) => adminApi.get(BASE, { ...options, params }),

  /** Detalle con items y notas. */
  get: (id, options) => adminApi.get(`${BASE}/${id}`, options),

  /**
   * Venta manual (nace CONFIRMADA y descuenta stock).
   * @param {{clienteNombre, clienteTelefono?, clienteDireccion?, clienteEmail?, fecha?, notas?, items: {productoId, cantidad, precioUnitario?}[]}} data
   */
  createManualSale: (data) => adminApi.post(BASE, data),

  /** @param {{clienteNombre?, clienteTelefono?, clienteDireccion?, clienteEmail?, notas?}} data */
  update: (id, data) => adminApi.patch(`${BASE}/${id}`, data),

  /** @param {'CONFIRMADO'|'ENTREGADO'|'CANCELADO'} estado */
  changeStatus: (id, estado) => adminApi.patch(`${BASE}/${id}/estado`, { estado }),
}
