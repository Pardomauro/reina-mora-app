import { adminApi } from './apiClient'

const BASE = '/admin/descuentos'

/**
 * Descuentos en lote (README backend 7.5). El alcance es `{ productoIds }` o `{ todos: true }`.
 * Para listar los productos en promo: adminProductsService.list({ conDescuento: true }).
 */
export const adminDiscountsService = {
  /**
   * Aplica (reemplaza) el descuento. `todos` = todos los productos activos.
   * @param {{porcentaje: number, hasta?: string, productoIds?: number[], todos?: true}} data
   * @returns {Promise<{actualizados: number}>}
   */
  apply: (data) => adminApi.post(`${BASE}/aplicar`, data),

  /**
   * Quita el descuento. `todos` = todos los que tengan uno cargado.
   * @param {{productoIds?: number[], todos?: true}} data
   * @returns {Promise<{actualizados: number}>}
   */
  remove: (data) => adminApi.post(`${BASE}/quitar`, data),
}
