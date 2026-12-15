import { api } from './apiClient'

// Carrito anónimo (README 4.1 y 5). Todas las respuestas traen el carrito completo.
// En productos que se venden por color, cada color es un renglón y se identifica con `colorId`.

const base = (token) => `/carrito/${encodeURIComponent(token)}`
const itemPath = (token, productoId, colorId) =>
  `${base(token)}/items/${productoId}${colorId ? `?colorId=${colorId}` : ''}`

export const cartService = {
  create: () => api.post('/carrito'),

  get: (token, options) => api.get(base(token), options),

  /** Agrega; si el producto (y color) ya estaba, suma la cantidad. */
  addItem: (token, productoId, cantidad, colorId) =>
    api.post(`${base(token)}/items`, { productoId, cantidad, ...(colorId && { colorId }) }),

  /** Fija la cantidad de un renglón. */
  updateItem: (token, productoId, colorId, cantidad) =>
    api.patch(itemPath(token, productoId, colorId), { cantidad }),

  removeItem: (token, productoId, colorId) => api.delete(itemPath(token, productoId, colorId)),

  clear: (token) => api.delete(base(token)),
}
