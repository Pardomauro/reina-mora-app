import { adminApi } from './apiClient'

const BASE = '/admin/categorias'

export const adminCategoriesService = {
  /** Todas (activas e inactivas) con `_count.productos`. */
  list: (options) => adminApi.get(BASE, options),

  get: (id, options) => adminApi.get(`${BASE}/${id}`, options),

  /** @param {{nombre, descripcion?}} data */
  create: (data) => adminApi.post(BASE, data),

  /** @param {{nombre?, descripcion?, activa?}} data */
  update: (id, data) => adminApi.patch(`${BASE}/${id}`, data),

  /** Borrado lógico. Para reactivar: update(id, { activa: true }). */
  deactivate: (id) => adminApi.delete(`${BASE}/${id}`),

  /** Sube o reemplaza la imagen (campo `imagen`). */
  uploadImage: (id, file) => {
    const form = new FormData()
    form.append('imagen', file)
    return adminApi.put(`${BASE}/${id}/imagen`, form)
  },

  removeImage: (id) => adminApi.delete(`${BASE}/${id}/imagen`),
}
