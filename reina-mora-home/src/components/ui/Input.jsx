import { useId } from 'react'
import { cn } from '../../utils/cn'
import Field from './Field'

/** Input de una sola línea inferior (DESIGN.MD "Email Input Field"). */
export default function Input({ label, error, hint, id, required, className, inputClassName, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId

  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={cn('field', inputClassName)}
        {...props}
      />
    </Field>
  )
}
