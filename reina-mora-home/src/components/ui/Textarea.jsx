import { useId } from 'react'
import { cn } from '../../utils/cn'
import Field from './Field'

export default function Textarea({ label, error, hint, id, required, rows = 3, className, ...props }) {
  const autoId = useId()
  const inputId = id ?? autoId

  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={className}>
      <textarea
        id={inputId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={cn('field resize-y')}
        {...props}
      />
    </Field>
  )
}
