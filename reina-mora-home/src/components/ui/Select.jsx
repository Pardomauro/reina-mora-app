import { useId } from 'react'
import Field from './Field'

/**
 * Select nativo con estilo de línea inferior.
 * `options`: [{ value, label, disabled? }]. `placeholder` agrega una opción vacía.
 */
export default function Select({ label, error, hint, id, required, options = [], placeholder, className, ...props }) {
  const autoId = useId()
  const selectId = id ?? autoId

  return (
    <Field label={label} htmlFor={selectId} error={error} hint={hint} required={required} className={className}>
      <div className="relative">
        <select
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${selectId}-error` : undefined}
          className="field cursor-pointer appearance-none pr-s36"
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className="pointer-events-none absolute top-1/2 right-s18 size-3 -translate-y-1/2 text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </Field>
  )
}
