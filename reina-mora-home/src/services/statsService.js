import { adminApi } from './apiClient'

const BASE = '/admin/estadisticas'

// Todas aceptan { desde, hasta } en "YYYY-MM-DD" (por defecto, el mes en curso).

export const statsService = {
  summary: (params, options) => adminApi.get(`${BASE}/resumen`, { ...options, params }),

  /** params.agrupacion: 'dia' | 'semana' | 'mes' */
  evolution: (params, options) => adminApi.get(`${BASE}/evolucion`, { ...options, params }),

  /** params.limit: 1–50 (def. 10) */
  topProducts: (params, options) => adminApi.get(`${BASE}/productos-mas-vendidos`, { ...options, params }),

  salesByCategory: (params, options) => adminApi.get(`${BASE}/ventas-por-categoria`, { ...options, params }),

  lossesByType: (params, options) => adminApi.get(`${BASE}/perdidas-por-tipo`, { ...options, params }),

  /** params.umbral: 0–1000 (def. 3). No usa rango de fechas. */
  lowStock: (params, options) => adminApi.get(`${BASE}/stock-bajo`, { ...options, params }),
}
