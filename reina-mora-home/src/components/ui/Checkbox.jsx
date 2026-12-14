import { useId } from 'react'
import { cn } from '../../utils/cn'

/** Casilla cuadrada de 1px; al marcarse se rellena de tinta. */
export default function Checkbox({ label, id, className, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId

  return (
    <label htmlFor={inputId} className={cn('inline-flex cursor-pointer items-center gap-s12 text-body', className)}>
      <input
        id={inputId}
        type="checkbox"
        className="size-4 shrink-0 cursor-pointer appearance-none rounded-[4px] border border-ink bg-cream transition-colors checked:bg-ink checked:shadow-[inset_0_0_0_3px_var(--color-cream)]"
        {...props}
      />
      {label}
    </label>
  )
}
