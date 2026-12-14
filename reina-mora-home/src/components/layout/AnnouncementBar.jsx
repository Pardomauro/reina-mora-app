import { Link } from 'react-router-dom'
import { SITE } from '../../utils/constants'

/** Franja superior en gris oscuro: el acento del 10% que enmarca la página. */
export default function AnnouncementBar() {
  return (
    <div className="bg-ink text-cream">
      <div className="container-page grid grid-cols-1 items-center py-[9px] text-caption tracking-soft md:grid-cols-3">
        <span className="hidden uppercase tracking-label opacity-70 md:block">{SITE.tagline}</span>
        <p className="text-center">{SITE.announcement}</p>
        <Link
          to="/tienda"
          className="hidden justify-self-end underline decoration-1 underline-offset-4 transition-opacity hover:opacity-70 md:block"
        >
          Ver la tienda →
        </Link>
      </div>
    </div>
  )
}
