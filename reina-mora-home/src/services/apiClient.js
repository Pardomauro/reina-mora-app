import { storage } from '../utils/storage'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/+$/, '')

const DEFAULT_MESSAGES = {
  0: 'No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.',
  401: 'Tu sesión venció. Volvé a ingresar.',
  404: 'No encontramos lo que buscabas.',
  429: 'Hiciste demasiadas solicitudes. Esperá un minuto e intentá de nuevo.',
  500: 'Ocurrió un error en el servidor. Intentá de nuevo más tarde.',
}

/** Error normalizado de la API: { status, message, messages } */
export class ApiError extends Error {
  constructor(status, message, messages = [message]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.messages = messages
  }
}

// Callback que el AuthProvider registra para cerrar sesión ante un 401.
let unauthorizedHandler = null
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

function buildQuery(params) {
  if (!params) return ''
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.append(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

/**
 * Hace un request a la API.
 * @param {string} path  ruta sin el prefijo /api (ej. "/productos")
 * @param {object} options
 * @param {string} [options.method]
 * @param {object|FormData} [options.body]
 * @param {object} [options.params]  query string (se omiten vacíos)
 * @param {boolean} [options.auth]   agrega el token del admin
 * @param {AbortSignal} [options.signal]
 */
export async function request(path, { method = 'GET', body, params, auth = false, signal } = {}) {
  const headers = { Accept: 'application/json' }
  const isFormData = body instanceof FormData

  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json'

  if (auth) {
    const token = storage.getAdminToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, DEFAULT_MESSAGES[0])
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    const raw = data && typeof data === 'object' ? data.message : null
    const messages = Array.isArray(raw) ? raw : raw ? [raw] : []
    const fallback = DEFAULT_MESSAGES[response.status] ?? DEFAULT_MESSAGES[response.status >= 500 ? 500 : 0]
    const message = messages.length ? messages.join('. ') : fallback

    if (response.status === 401 && auth && unauthorizedHandler) unauthorizedHandler()

    throw new ApiError(response.status, message, messages.length ? messages : [message])
  }

  return data
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
}

/** Igual que `api` pero siempre autenticado (rutas /admin y /auth/me). */
export const adminApi = {
  get: (path, options) => api.get(path, { ...options, auth: true }),
  post: (path, body, options) => api.post(path, body, { ...options, auth: true }),
  put: (path, body, options) => api.put(path, body, { ...options, auth: true }),
  patch: (path, body, options) => api.patch(path, body, { ...options, auth: true }),
  delete: (path, options) => api.delete(path, { ...options, auth: true }),
}
