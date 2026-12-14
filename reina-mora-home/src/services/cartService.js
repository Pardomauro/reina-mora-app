import { api } from './apiClient'

// Carrito anónimo (README 4.1 y 5). Todas las respuestas traen el carrito completo.

const base = (token) => `/carrito/${encodeURIComponent(token)}`

export const cartService = {
  create: () => api.post('/carrito'),

  get: (token, options) => api.get(base(token), options),

  /** Agrega; si el producto ya estaba, suma la cantidad. */
  addItem: (token, productoId, cantidad) => api.post(`${base(token)}/items`, { productoId, cantidad }),

  /** Fija la cantidad de un producto. */
  updateItem: (token, productoId, cantidad) => api.patch(`${base(token)}/items/${productoId}`, { cantidad }),

  removeItem: (token, productoId) => api.delete(`${base(token)}/items/${productoId}`),

  clear: (token) => api.delete(base(token)),
}
