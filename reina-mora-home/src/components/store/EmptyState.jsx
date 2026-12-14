import { cn } from '../../utils/cn'

/** Estado vacío / sin resultados: texto centrado y una acción opcional. */
export default function EmptyState({ title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center gap-s12 px-s18 py-s90 text-center', className)}>
      <p className="font-serif text-heading">{title}</p>
      {description && <p className="max-w-sm font-serif text-body-lg text-muted">{description}</p>}
      {action && <div className="mt-s18">{action}</div>}
    </div>
  )
}
