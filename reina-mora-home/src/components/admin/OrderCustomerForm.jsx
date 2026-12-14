import { useState } from 'react'
import { hasErrors, pickChanged } from '../../utils/forms'
import { validateOrderCustomer } from '../../utils/validation'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import TextButton from '../ui/TextButton'

const FIELDS = ['clienteNombre', 'clienteTelefono', 'clienteDireccion', 'clienteEmail']

/** Corrige los datos del cliente de un pedido. Envía solo lo que cambió. */
export default function OrderCustomerForm({ order, onSubmit, onCancel, submitting = false, error }) {
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map((key) => [key, order[key] ?? ''])))
  const [errors, setErrors] = useState({})

  const handleChange = (event) => setValues((prev) => ({ ...prev, [event.target.name]: event.target.value }))

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateOrderCustomer(values)
    setErrors(validation)
    if (hasErrors(validation)) return

    const payload = {
      clienteNombre: values.clienteNombre.trim(),
      clienteTelefono: values.clienteTelefono.trim() || null,
      clienteDireccion: values.clienteDireccion.trim() || null,
      clienteEmail: values.clienteEmail.trim().toLowerCase() || null,
    }
    onSubmit(pickChanged(order, payload))
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-s18">
      <Input label="Nombre" name="clienteNombre" maxLength={150} required value={values.clienteNombre} onChange={handleChange} error={errors.clienteNombre} />
      <Input label="Teléfono" name="clienteTelefono" type="tel" maxLength={30} value={values.clienteTelefono} onChange={handleChange} error={errors.clienteTelefono} />
      <Input label="Dirección" name="clienteDireccion" maxLength={255} value={values.clienteDireccion} onChange={handleChange} error={errors.clienteDireccion} />
      <Input label="Email" name="clienteEmail" type="email" maxLength={150} value={values.clienteEmail} onChange={handleChange} error={errors.clienteEmail} />
      <ErrorMessage error={error} />
      <div className="flex items-center justify-end gap-s24">
        <TextButton underline={false} onClick={onCancel} className="text-muted">
          Cancelar
        </TextButton>
        <TextButton type="submit" loading={submitting} loadingText="Guardando…">
          Guardar
        </TextButton>
      </div>
    </form>
  )
}
