import { useState } from 'react'
import { SHIPPING_PICKUP } from '../../utils/constants'
import { validateCheckout } from '../../utils/validation'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import TextButton from '../ui/TextButton'
import ShippingOptions from './ShippingOptions'

const INITIAL_VALUES = { nombreApellido: '', telefono: '', direccion: '' }

/**
 * Datos del cliente para el pedido. Valida con las mismas reglas que la API
 * y entrega los valores limpios a `onSubmit`.
 * La forma de entrega la maneja la página (`metodoEnvio` / `onMetodoEnvioChange`)
 * porque el resumen necesita su costo.
 */
export default function CheckoutForm({
  onSubmit,
  submitting = false,
  disabled = false,
  serverError,
  shippingOptions = [],
  metodoEnvio = '',
  onMetodoEnvioChange,
}) {
  const [values, setValues] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const pickup = metodoEnvio === SHIPPING_PICKUP

  const revalidate = (next) => {
    if (submitted) setErrors(validateCheckout(next))
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    const next = { ...values, [name]: value }
    setValues(next)
    revalidate({ ...next, metodoEnvio })
  }

  const handleShippingChange = (metodo) => {
    onMetodoEnvioChange(metodo)
    revalidate({ ...values, metodoEnvio: metodo })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)
    const validation = validateCheckout({ ...values, metodoEnvio })
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    onSubmit({
      nombreApellido: values.nombreApellido.trim(),
      telefono: values.telefono.trim(),
      metodoEnvio,
      // Con retiro no se manda dirección
      ...(!pickup && { direccion: values.direccion.trim() }),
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

      <ShippingOptions
        options={shippingOptions}
        value={metodoEnvio}
        onChange={handleShippingChange}
        error={errors.metodoEnvio}
      />

      {pickup ? (
        <p className="rounded-[var(--radius-control)] bg-paper px-s18 py-s12 text-body">
          Retirás personalmente: te enviamos la ubicación exacta por WhatsApp. No hace falta dirección.
        </p>
      ) : (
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
      )}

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
