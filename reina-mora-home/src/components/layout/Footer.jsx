import { Link } from 'react-router-dom'
import { SITE } from '../../utils/constants'
import Logo from './Logo'

const footerLink = 'w-fit text-small text-cream/70 transition-colors hover:text-cream'

/** Pie oscuro a todo el ancho: la única inversión del sistema (DESIGN.MD "Footer"). */
export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-s120 bg-ink text-cream">
      <div className="container-page pt-s90 pb-s36">
        <div className="grid gap-s60 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="inline-block rounded-[var(--radius-inner)] bg-cream px-s18 py-s12">
              <Logo className="h-14 mix-blend-multiply" />
            </div>
            <p className="mt-s24 max-w-sm font-serif text-body-lg text-cream/80">
              Manteles, repasadores, caminos de mesa y otros textiles para vestir tu casa.
            </p>
            <a
              href={SITE.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-s24 inline-flex items-center gap-s12 rounded-[var(--radius-control)] border border-cream/30 px-s18 py-s12 text-small transition-colors hover:border-cream hover:bg-cream hover:text-ink"
            >
              Instagram · @{SITE.instagram}
            </a>
          </div>

          <nav aria-label="Pie de página" className="flex flex-col items-start gap-s12">
            <span className="mb-s6 text-caption font-semibold uppercase tracking-label">Tienda</span>
            <Link to="/" className={footerLink}>
              Inicio
            </Link>
            <Link to="/tienda" className={footerLink}>
              Todos los productos
            </Link>
          </nav>

          <div className="flex flex-col gap-s12">
            <span className="mb-s6 text-caption font-semibold uppercase tracking-label">Cómo comprar</span>
            <p className="max-w-xs text-small text-cream/70">
              Agregá productos al carrito, completá tus datos y te escribimos por WhatsApp para coordinar el pago y la
              entrega.
            </p>
          </div>
        </div>

        <div className="mt-s90 flex flex-wrap items-center justify-between gap-s12 border-t border-cream/15 pt-s24 text-caption text-cream/60">
          <span>© {year} Reina Mora · {SITE.tagline}</span>
          <Link to="/admin" className="underline underline-offset-4 transition-colors hover:text-cream">
            Acceso administrador
          </Link>
        </div>
      </div>
    </footer>
  )
}
