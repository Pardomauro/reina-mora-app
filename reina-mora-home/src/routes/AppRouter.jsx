import { lazy, Suspense } from 'react'
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import AdminLayout from '../components/layout/AdminLayout'
import ScrollToTop from '../components/layout/ScrollToTop'
import StoreLayout from '../components/layout/StoreLayout'
import Loader from '../components/ui/Loader'
import { AuthProvider } from '../context/AuthProvider'
import { CartProvider } from '../context/CartProvider'
import ProtectedRoute from './ProtectedRoute'

// Tienda
const HomePage = lazy(() => import('../pages/store/HomePage'))
const CatalogPage = lazy(() => import('../pages/store/CatalogPage'))
const ProductDetailPage = lazy(() => import('../pages/store/ProductDetailPage'))
const CheckoutPage = lazy(() => import('../pages/store/CheckoutPage'))
const NotFoundPage = lazy(() => import('../pages/store/NotFoundPage'))

// Admin
const LoginPage = lazy(() => import('../pages/admin/LoginPage'))
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'))
const CategoriesPage = lazy(() => import('../pages/admin/CategoriesPage'))
const ProductsPage = lazy(() => import('../pages/admin/ProductsPage'))
const ProductEditPage = lazy(() => import('../pages/admin/ProductEditPage'))
const OrdersPage = lazy(() => import('../pages/admin/OrdersPage'))
const OrderDetailPage = lazy(() => import('../pages/admin/OrderDetailPage'))
const ManualSalePage = lazy(() => import('../pages/admin/ManualSalePage'))
const LossesPage = lazy(() => import('../pages/admin/LossesPage'))
const DiscountsPage = lazy(() => import('../pages/admin/DiscountsPage'))

/** La tienda usa el carrito; el panel no lo necesita. */
function StoreShell() {
  return (
    <CartProvider>
      <StoreLayout />
    </CartProvider>
  )
}

/** El panel usa la sesión del admin; la tienda no la necesita. */
function AdminShell() {
  return (
    <AuthProvider>
      <Suspense fallback={<Loader fullPage />}>
        <Outlet />
      </Suspense>
    </AuthProvider>
  )
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<StoreShell />}>
          <Route index element={<HomePage />} />
          <Route path="tienda" element={<CatalogPage />} />
          <Route path="producto/:slug" element={<ProductDetailPage />} />
          <Route path="pedido" element={<CheckoutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin" element={<AdminShell />}>
          <Route path="login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="pedidos" element={<OrdersPage />} />
            <Route path="pedidos/:id" element={<OrderDetailPage />} />
            <Route path="ventas/nueva" element={<ManualSalePage />} />
            <Route path="productos" element={<ProductsPage />} />
            {/* keys distintas: al pasar de "nuevo" a ":id" el componente se vuelve a montar */}
            <Route path="productos/nuevo" element={<ProductEditPage key="nuevo" />} />
            <Route path="productos/:id" element={<ProductEditPage key="editar" />} />
            <Route path="categorias" element={<CategoriesPage />} />
            <Route path="descuentos" element={<DiscountsPage />} />
            <Route path="perdidas" element={<LossesPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
