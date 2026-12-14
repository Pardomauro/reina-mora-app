import { cn } from '../../utils/cn'
import TextButton from './TextButton'

/** Paginación en texto: "Anterior   2 / 5   Siguiente". Usa el `meta` de la API. */
export default function Pagination({ page, totalPages, onChange, className }) {
  if (!totalPages || totalPages <= 1) return null

  return (
    <nav aria-label="Paginación" className={cn('flex items-center justify-center gap-s24', className)}>
      <TextButton variant="outline" className="px-s18 py-s12" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        ← Anterior
      </TextButton>
      <span className="text-small tabular-nums text-muted">
        Página {page} de {totalPages}
      </span>
      <TextButton variant="outline" className="px-s18 py-s12" onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
        Siguiente →
      </TextButton>
    </nav>
  )
}
