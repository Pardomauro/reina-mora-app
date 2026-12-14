import { adminApi, api } from './apiClient'

export const authService = {
  /** → { accessToken, admin: { id, email, nombre } } */
  login: (email, password) => api.post('/auth/login', { email, password }),

  /** Valida el token guardado → { id, email, nombre } */
  me: (options) => adminApi.get('/auth/me', options),
}
