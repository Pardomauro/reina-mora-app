import { cn } from '../../utils/cn'

export default function Loader({ label = 'Cargando…', fullPage = false, className }) {
  return (
    <div
      role="status"
      className={cn('flex items-center justify-center', fullPage ? 'min-h-[60vh]' : 'py-s60', className)}
    >
      <span className="flex items-center gap-s12 text-muted">
        <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-line border-t-ink" />
        <span className="label">{label}</span>
      </span>
    </div>
  )
}
