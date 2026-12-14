import { useEffect } from 'react'
import { SITE } from '../utils/constants'

/** Título de la pestaña: "Tienda — Reina Mora". */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — ${SITE.name}` : SITE.name
  }, [title])
}
