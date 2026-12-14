import { Link } from 'react-router-dom'
import logo from '../../assets/logo-reina-mora.webp'
import { SITE } from '../../utils/constants'
import { cn } from '../../utils/cn'

/**
 * Logo horizontal (recortado de public/logo-reinamora.webp).
 * La altura se controla con `className` (por defecto h-12).
 */
export default function Logo({ to = '/', className }) {
  return (
    <Link to={to} className="inline-block shrink-0 transition-opacity hover:opacity-75" aria-label={`${SITE.name} — inicio`}>
      <img src={logo} alt={`${SITE.name} ${SITE.tagline}`} width="736" height="334" className={cn('h-12 w-auto', className)} />
    </Link>
  )
}
