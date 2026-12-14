import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useFetch } from '../../hooks/useFetch'
import { adminOrdersService } from '../../services/adminOrdersService'
import { cn } from '../../utils/cn'
import ErrorBoundary from '../ui/ErrorBoundary'
import Loader from '../ui/Loader'
import SkipLink from '../ui/SkipLink'
import Logo from './Logo'

const ADMIN_NAV = [
  { to: '/admin', label: 'Resumen', end: true },
  { to: '/admin/pedidos', label: 'Pedidos' },
  { to: '/admin/ventas/nueva', label: 'Venta manual' },
  { to: '/admin/productos', label: 'Productos' },
  { to: '/admin/categorias', label: 'Categorías' },
  { to: '/admin/descuentos', label: 'Descuentos' },
  { to: '/admin/perdidas', label: 'Pérdidas' },
]

const navLinkClass = ({ isActive }) =>
  cn(
    '-mx-s12 flex items-center rounded-[var(--radius-control)] px-s12 py-s6 transition-colors',
    isActive ? 'bg-ink text-cream' : 'hover:bg-paper',
  )

export default function AdminLayout() {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()

  // Pedidos pendientes para el menú (se recuenta al navegar o cuando una página lo pide)
  const pending = useFetch(
    ({ signal }) => adminOrdersService.list({ estado: 'PENDIENTE', limit: 1 }, { signal }),
    [pathname],
  )
  const pendingCount = pending.data?.meta?.total ?? 0

  const handleLogout = () => {
    logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <SkipLink />
      <aside className="flex flex-col border-b border-line bg-cream px-s24 py-s18 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0 md:py-s30">
        <div className="flex items-center justify-between">
          <div>
            <Logo to="/admin" className="h-10 mix-blend-multiply md:h-14" />
            <p className="eyebrow mt-s6">Administración</p>
          </div>
          <button
            type="button"
            className="btn btn-outline px-s18 py-s6 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="admin-nav"
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? 'Cerrar' : 'Menú'}
          </button>
        </div>

        <div id="admin-nav" className={cn('flex-1 flex-col', menuOpen ? 'flex' : 'hidden md:flex')}>
          <nav aria-label="Panel" className="mt-s30 flex flex-col gap-1 text-body-lg md:mt-s36 md:text-body">
            {ADMIN_NAV.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass} onClick={() => setMenuOpen(false)}>
                {link.label}
                {link.to === '/admin/pedidos' && pendingCount > 0 && (
                  <span
                    className="ml-auto rounded-full bg-paper px-s6 text-caption font-medium tabular-nums text-ink"
                    aria-label={`${pendingCount} pendientes`}
                  >
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="mt-s30 flex flex-col items-start gap-s6 border-t border-line-soft pt-s18 text-small md:mt-auto">
            {admin && <span className="text-muted">{admin.nombre}</span>}
            <Link to="/" className="link">
              Ver la tienda
            </Link>
            <button type="button" onClick={handleLogout} className="link">
              Cerrar sesión
            </button>
          </div>
        </div>
      </aside>

      <main id="contenido" tabIndex={-1} className="min-w-0 px-s18 py-s30 outline-none md:px-s60 md:py-s60">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<Loader fullPage />}>
            <Outlet context={{ refreshPending: pending.reload }} />
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}
