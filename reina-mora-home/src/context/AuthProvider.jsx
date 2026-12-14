import { useCallback, useEffect, useMemo, useState } from 'react'
import { setUnauthorizedHandler } from '../services/apiClient'
import { authService } from '../services/authService'
import { storage } from '../utils/storage'
import { AuthContext } from './AuthContext'

/**
 * Sesión del admin (README 6):
 * - El JWT dura 8 h y no hay refresh: ante cualquier 401 se cierra la sesión.
 * - Al recargar, el token guardado se valida con GET /auth/me.
 */
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [checking, setChecking] = useState(() => Boolean(storage.getAdminToken()))
  const [sessionExpired, setSessionExpired] = useState(false)

  // Cualquier 401 en una ruta admin cierra la sesión
  useEffect(() => {
    setUnauthorizedHandler(() => {
      storage.removeAdminToken()
      setAdmin(null)
      setSessionExpired(true)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  // Valida el token guardado
  useEffect(() => {
    if (!storage.getAdminToken()) return
    const controller = new AbortController()

    authService
      .me({ signal: controller.signal })
      .then(setAdmin)
      .catch(() => {
        // 401 ya lo maneja el handler; otros errores (sin conexión) llevan al login
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false)
      })

    return () => controller.abort()
  }, [])

  const login = useCallback(async (email, password) => {
    const { accessToken, admin: loggedAdmin } = await authService.login(email, password)
    storage.setAdminToken(accessToken)
    setAdmin(loggedAdmin)
    setSessionExpired(false)
    return loggedAdmin
  }, [])

  const logout = useCallback(() => {
    storage.removeAdminToken()
    setAdmin(null)
    setSessionExpired(false)
  }, [])

  const value = useMemo(
    () => ({
      admin,
      isAuthenticated: Boolean(admin),
      loading: checking,
      sessionExpired,
      login,
      logout,
    }),
    [admin, checking, sessionExpired, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
