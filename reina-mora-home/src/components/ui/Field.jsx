import { cn } from '../../utils/cn'

/** Envoltorio de campo: etiqueta + control + error/ayuda. */
export default function Field({ label, htmlFor, error, hint, required, className, children }) {
  return (
    <div className={cn('flex flex-col gap-s6', className)}>
      {label && (
        <label htmlFor={htmlFor} className="eyebrow">
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-small">
          — {error}
        </p>
      ) : hint ? (
        <p className="text-caption text-muted">{hint}</p>
      ) : null}
    </div>
  )
}
