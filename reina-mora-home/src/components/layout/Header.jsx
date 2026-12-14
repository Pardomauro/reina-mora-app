import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import { cn } from '../../utils/cn'
import Logo from './Logo'

const NAV_LINKS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/tienda', label: 'Tienda' },
]

const navLinkClass = ({ isActive }) =>
  cn(
    'label relative py-s6 transition-colors',
    isActive ? 'text-ink' : 'text-muted hover:text-ink',
    isActive && 'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-ink',
  )

const mobileLinkClass = ({ isActive }) =>
  cn('font-serif text-heading-sm transition-colors', isActive ? 'text-ink underline decoration-1 underline-offset-8' : 'text-muted')

/** Navegación fija, plana, sobre el lienzo beige (DESIGN.MD "Top Navigation Bar"). */
export default function Header() {
  const { itemCount, open } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-sm">
      <div className="container-page flex items-center justify-between gap-s24 py-s12">
        <div className="flex items-center gap-s60">
          <Logo className="h-11 mix-blend-multiply md:h-14" />
          <nav aria-label="Principal" className="hidden gap-s30 md:flex">
            {NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-s12">
          <button
            type="button"
            onClick={open}
            className="group inline-flex cursor-pointer items-center gap-s12 rounded-full border border-ink py-s6 pr-s6 pl-s18 text-small font-medium transition-colors hover:bg-ink hover:text-cream"
          >
            <span>Carrito</span>
            <span
              className="inline-flex min-w-7 items-center justify-center rounded-full bg-ink px-1.5 py-0.5 text-caption tabular-nums text-cream transition-colors group-hover:bg-cream group-hover:text-ink"
              aria-label={`${itemCount} productos`}
            >
              {itemCount}
            </span>
          </button>
          <button
            type="button"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-cream md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuOpen((value) => !value)}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5">
              {menuOpen ? (
                <path d="M4 4l12 12M16 4 4 16" strokeLinecap="round" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Principal"
          className="container-page flex flex-col gap-s18 border-t border-line py-s24 md:hidden"
        >
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={mobileLinkClass} onClick={closeMenu}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  )
}
