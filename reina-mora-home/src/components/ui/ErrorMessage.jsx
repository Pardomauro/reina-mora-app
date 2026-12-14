import { cn } from '../../utils/cn'
import TextButton from './TextButton'

/** Muestra un error de la API (o un texto) con opción de reintentar. */
export default function ErrorMessage({ error, onRetry, className }) {
  if (!error) return null
  const message = typeof error === 'string' ? error : error.message || 'Ocurrió un error inesperado.'

  return (
    <div role="alert" className={cn('flex flex-col items-start gap-s6 rounded-[var(--radius-control)] border-l-4 border-ink bg-cream px-s18 py-s12', className)}>
      <p className="text-body">{message}</p>
      {onRetry && <TextButton onClick={onRetry}>Reintentar</TextButton>}
    </div>
  )
}
