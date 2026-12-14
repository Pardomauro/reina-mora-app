import { Navigate, useLocation } from 'react-router-dom'
import Loader from '../components/ui/Loader'
import { useAuth } from '../hooks/useAuth'

/** Solo deja pasar con sesión de admin; si no, va al login y recuerda a dónde volver. */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loader fullPage label="Verificando sesión…" />

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  return children
}
