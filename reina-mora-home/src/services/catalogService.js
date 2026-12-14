import { api } from './apiClient'

// Endpoints públicos del catálogo (README 5)

export const catalogService = {
  /** Categorías activas ordenadas por nombre. */
  getCategories: (options) => api.get('/categorias', options),

  getCategory: (slug, options) => api.get(`/categorias/${encodeURIComponent(slug)}`, options),

  /**
   * Listado paginado.
   * @param {{categoria?, buscar?, destacado?, orden?, page?, limit?}} params
   */
  getProducts: (params, options) => api.get('/productos', { ...options, params }),

  getProduct: (slug, options) => api.get(`/productos/${encodeURIComponent(slug)}`, options),
}
