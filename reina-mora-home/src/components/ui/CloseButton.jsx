import { cn } from '../../utils/cn'

/** Botón circular con una × dibujada; área de clic de 36px. */
export default function CloseButton({ label = 'Cerrar', className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-ink hover:text-cream',
        className,
      )}
      {...props}
    >
      <svg aria-hidden="true" viewBox="0 0 14 14" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2 2l10 10M12 2 2 12" strokeLinecap="round" />
      </svg>
    </button>
  )
}
