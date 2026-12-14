import { cn } from '../../utils/cn'

/**
 * Botón. Por defecto es de texto (sin fondo, subrayado, mayúsculas).
 * `variant` solo cambia el aspecto: 'text' | 'solid' (acción principal) | 'outline' (secundaria).
 */
export default function TextButton({
  type = 'button',
  loading = false,
  loadingText = 'Procesando…',
  disabled,
  underline = true,
  uppercase = true,
  variant = 'text',
  className,
  children,
  ...props
}) {
  const isText = variant === 'text'

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        isText && 'inline-flex cursor-pointer items-center gap-s6 py-s6 text-left transition-colors hover:text-mist',
        isText && 'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink',
        isText && (uppercase ? 'label' : 'text-body'),
        isText && underline && 'underline decoration-1 underline-offset-4',
        !isText && 'btn',
        !isText && (variant === 'outline' ? 'btn-outline' : 'btn-solid'),
        !isText && loading && 'animate-pulse',
        className,
      )}
      {...props}
    >
      {loading ? loadingText : children}
    </button>
  )
}
