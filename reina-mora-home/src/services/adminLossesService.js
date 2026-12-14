import { adminApi } from './apiClient'

const BASE = '/admin/perdidas'

export const adminLossesService = {
  /** @param {{tipo?, productoId?, desde?, hasta?, page?, limit?}} params */
  list: (params, options) => adminApi.get(BASE, { ...options, params }),

  get: (id, options) => adminApi.get(`${BASE}/${id}`, options),

  /** @param {{tipo, productoId?, cantidad?, monto?, descripcion?, fecha?, reponerStock?}} data */
  create: (data) => adminApi.post(BASE, data),

  /** Solo se pueden cambiar monto, descripcion y fecha. */
  update: (id, data) => adminApi.patch(`${BASE}/${id}`, data),

  /** Borra y revierte su efecto en el stock. */
  remove: (id) => adminApi.delete(`${BASE}/${id}`),
}
