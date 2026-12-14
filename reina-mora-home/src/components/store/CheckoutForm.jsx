import { useState } from 'react'
import { validateCheckout } from '../../utils/validation'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import TextButton from '../ui/TextButton'

const INITIAL_VALUES = { nombreApellido: '', telefono: '', direccion: '', email: '' }

/**
 * Datos del cliente para el pedido. Valida con las mismas reglas que la API
 * y entrega los valores limpios a `onSubmit`.
 */
export default function CheckoutForm({ onSubmit, submitting = false, disabled = false, serverError }) {
  const [values, setValues] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    const next = { ...values, [name]: value }
    setValues(next)
    if (submitted) setErrors(validateCheckout(next))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)
    const validation = validateCheckout(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    onSubmit({
      nombreApellido: values.nombreApellido.trim(),
      telefono: values.telefono.trim(),
      direccion: values.direccion.trim(),
      email: values.email.trim().toLowerCase(),
    })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-s24">
      <Input
        label="Nombre y apellido"
        name="nombreApellido"
        autoComplete="name"
        maxLength={150}
        required
        value={values.nombreApellido}
        onChange={handleChange}
        error={errors.nombreApellido}
      />
      <Input
        label="Teléfono"
        name="telefono"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={30}
        placeholder="+54 9 11 5555-1234"
        required
        value={values.telefono}
        onChange={handleChange}
        error={errors.telefono}
        hint="Te vamos a escribir a este número por WhatsApp."
      />
      <Input
        label="Dirección de entrega"
        name="direccion"
        autoComplete="street-address"
        maxLength={255}
        placeholder="Calle, número, localidad"
        required
        value={values.direccion}
        onChange={handleChange}
        error={errors.direccion}
      />
      <Input
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="tu@email.com"
        required
        value={values.email}
        onChange={handleChange}
        error={errors.email}
      />

      <ErrorMessage error={serverError} />

      <div className="flex flex-col items-stretch gap-s12 pt-s6 sm:items-start">
        <TextButton
          type="submit"
          variant="solid"
          className="py-[17px]"
          loading={submitting}
          loadingText="Enviando pedido…"
          disabled={disabled}
        >
          Enviar pedido por WhatsApp
        </TextButton>
        <p className="max-w-md text-caption text-muted">
          Registramos tu pedido y te llevamos a WhatsApp con el detalle para coordinar el pago y la entrega.
        </p>
      </div>
    </form>
  )
}
