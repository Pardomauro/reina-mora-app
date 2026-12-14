import { cn } from '../../utils/cn'

/** Estado activo/inactivo en texto (el sistema no usa badges de color). */
export default function StatusText({ active, activeLabel = 'Activo', inactiveLabel = 'Inactivo', className }) {
  return (
    <span className={cn('inline-flex items-center gap-s6 text-small', !active && 'text-muted', className)}>
      <span aria-hidden="true" className={cn('size-1.5', active ? 'bg-ink' : 'border border-muted')} />
      {active ? activeLabel : inactiveLabel}
    </span>
  )
}
