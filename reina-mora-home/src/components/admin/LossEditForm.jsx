import { useState } from 'react'
import { LOSS_TYPES } from '../../utils/constants'
import { dateInputToApi, toISODate } from '../../utils/format'
import { hasErrors, parseMoney, pickChanged } from '../../utils/forms'
import { validateLossEdit } from '../../utils/validation'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import Textarea from '../ui/Textarea'
import TextButton from '../ui/TextButton'

/** Edición de pérdida: la API solo permite cambiar monto, descripción y fecha. */
export default function LossEditForm({ loss, onSubmit, onCancel, submitting = false, error }) {
  const originalDate = toISODate(new Date(loss.fecha))
  const [values, setValues] = useState({
    monto: String(loss.monto),
    descripcion: loss.descripcion ?? '',
    fecha: originalDate,
  })
  const [errors, setErrors] = useState({})

  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateLossEdit(values)
    setErrors(validation)
    if (hasErrors(validation)) return

    const payload = pickChanged(
      { monto: loss.monto, descripcion: loss.descripcion ?? '' },
      { monto: parseMoney(values.monto), descripcion: values.descripcion.trim() },
    )
    if (values.fecha && values.fecha !== originalDate) payload.fecha = dateInputToApi(values.fecha)
    onSubmit(payload)
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-s24">
      <p className="text-body text-muted">
        {LOSS_TYPES[loss.tipo]?.label}
        {loss.producto && ` · ${loss.producto.nombre}`}
        {loss.cantidad ? ` × ${loss.cantidad}` : ''}
        <br />
        Para cambiar el tipo, el producto o la cantidad, borrá la pérdida y cargala de nuevo.
      </p>
      <div className="grid gap-s24 sm:grid-cols-2">
        <Input
          label="Monto"
          inputMode="decimal"
          value={values.monto}
          onChange={(event) => set('monto', event.target.value)}
          error={errors.monto}
        />
        <Input label="Fecha" type="date" max={toISODate()} value={values.fecha} onChange={(event) => set('fecha', event.target.value)} />
      </div>
      <Textarea
        label="Descripción"
        rows={2}
        maxLength={1000}
        value={values.descripcion}
        onChange={(event) => set('descripcion', event.target.value)}
        error={errors.descripcion}
      />
      <ErrorMessage error={error} />
      <div className="flex items-center justify-end gap-s24">
        <TextButton underline={false} onClick={onCancel} className="text-muted">
          Cancelar
        </TextButton>
        <TextButton type="submit" loading={submitting} loadingText="Guardando…">
          Guardar cambios
        </TextButton>
      </div>
    </form>
  )
}
