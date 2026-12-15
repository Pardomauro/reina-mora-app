import { adminApi } from './apiClient'

const BASE = '/admin/productos'

export const adminProductsService = {
  /**
   * Listado paginado (activos e inactivos).
   * `precio` es el de lista; la promo llega en `descuento`, `descuentoHasta`, `descuentoVigente` y `precioFinal`.
   * @param {{categoriaId?, buscar?, activo?, destacado?, sinStock?, conDescuento?, orden?, page?, limit?}} params
   */
  list: (params, options) => adminApi.get(BASE, { ...options, params }),

  get: (id, options) => adminApi.get(`${BASE}/${id}`, options),

  /**
   * @param {{categoriaId, nombre, descripcion?, precio, costo?, stock?, destacado?, colores?}} data
   * `colores`: [{ id?, nombre, hex?, stock }]. Al editar es la lista completa; con colores, `stock` se ignora.
   */
  create: (data) => adminApi.post(BASE, data),

  /** Mismos campos que create, todos opcionales, + `activo`. */
  update: (id, data) => adminApi.patch(`${BASE}/${id}`, data),

  /** Borrado lógico. */
  deactivate: (id) => adminApi.delete(`${BASE}/${id}`),

  priceHistory: (id, options) => adminApi.get(`${BASE}/${id}/historial-precios`, options),

  /** Agrega de 1 a 5 imágenes (campo `imagenes`). Responde el producto actualizado. */
  addImages: (id, files) => {
    const form = new FormData()
    for (const file of files) form.append('imagenes', file)
    return adminApi.post(`${BASE}/${id}/imagenes`, form)
  },

  /** `imagenIds`: todos los ids del producto en el orden deseado. */
  reorderImages: (id, imagenIds) => adminApi.patch(`${BASE}/${id}/imagenes/orden`, { imagenIds }),

  deleteImage: (id, imagenId) => adminApi.delete(`${BASE}/${id}/imagenes/${imagenId}`),
}
