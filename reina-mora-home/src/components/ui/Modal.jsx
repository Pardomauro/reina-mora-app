import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../utils/cn'
import CloseButton from './CloseButton'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Panel superpuesto plano (sin sombra ni radio).
 * variant: 'center' (diálogo) | 'right' (panel lateral, ej. carrito).
 */
export default function Modal({ open, onClose, title, variant = 'center', footer, className, children }) {
  const titleId = useId()
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.()
        return
      }
      // Mantiene el foco dentro del panel (Tab / Shift+Tab ciclan)
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(FOCUSABLE)
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if (event.shiftKey && (active === first || active === panelRef.current)) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && active === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-full flex-col overflow-hidden bg-cream outline-none',
          variant === 'right'
            ? 'ml-auto h-full w-full max-w-md md:rounded-l-[var(--radius-card)]'
            : 'm-auto max-h-[90vh] w-[calc(100%-36px)] max-w-lg rounded-[var(--radius-card)]',
          className,
        )}
      >
        <header className="flex items-center justify-between gap-s12 border-b border-line-soft px-s24 py-s18 md:px-s30">
          {title ? (
            <h2 id={titleId} className="text-heading-sm">
              {title}
            </h2>
          ) : (
            <span />
          )}
          <CloseButton onClick={onClose} />
        </header>
        <div className="flex-1 overflow-y-auto px-s24 py-s18 md:px-s30">{children}</div>
        {footer && <footer className="border-t border-line-soft bg-cream px-s24 py-s24 md:px-s30">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
