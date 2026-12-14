import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import CartDrawer from '../store/CartDrawer'
import ErrorBoundary from '../ui/ErrorBoundary'
import Loader from '../ui/Loader'
import SkipLink from '../ui/SkipLink'
import AnnouncementBar from './AnnouncementBar'
import Footer from './Footer'
import Header from './Header'

export default function StoreLayout() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <AnnouncementBar />
      <Header />
      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-[1280px] flex-1 outline-none">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<Loader fullPage />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <CartDrawer />
    </div>
  )
}
