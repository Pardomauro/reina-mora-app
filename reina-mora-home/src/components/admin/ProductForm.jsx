import { useState } from 'react'
import { formatCurrency } from '../../utils/format'
import { hasErrors, parseMoney, pickChanged } from '../../utils/forms'
import { validateProduct } from '../../utils/validation'
import Checkbox from '../ui/Checkbox'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Textarea from '../ui/Textarea'
import TextButton from '../ui/TextButton'

const toText = (value) => (value === null || value === undefined ? '' : String(value))

/**
 * Crear o editar un producto.
 * `categories`: listado admin (se ofrecen las activas + la actual aunque esté inactiva).
 * Al editar, `onSubmit` recibe solo los campos que cambiaron.
 */
export default function ProductForm({ product, categories = [], onSubmit, submitting = false, error }) {
  const isEdit = Boolean(product)
  const [values, setValues] = useState({
    categoriaId: toText(product?.categoriaId ?? product?.categoria?.id),
    nombre: product?.nombre ?? '',
    descripcion: product?.descripcion ?? '',
    precio: toText(product?.precio),
    costo: toText(product?.costo),
    stock: toText(product?.stock ?? 0),
    destacado: product?.destacado ?? false,
  })
  const [errors, setErrors] = useState({})

  const categoryOptions = categories
    .filter((category) => category.activa || String(category.id) === values.categoriaId)
    .map((category) => ({
      value: String(category.id),
      label: category.activa ? category.nombre : `${category.nombre} (inactiva)`,
    }))

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setValues((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateProduct(values)
    setErrors(validation)
    if (hasErrors(validation)) return

    const payload = {
      categoriaId: Number(values.categoriaId),
      nombre: values.nombre.trim(),
      descripcion: values.descripcion.trim() || null,
      precio: parseMoney(values.precio),
      costo: values.costo.trim() ? parseMoney(values.costo) : null,
      stock: values.stock.trim() ? Number(values.stock) : 0,
      destacado: values.destacado,
    }

    if (isEdit) {
      onSubmit(pickChanged({ ...product, categoriaId: product.categoriaId ?? product.categoria?.id }, payload))
    } else {
      if (payload.descripcion === null) delete payload.descripcion
      if (payload.costo === null) delete payload.costo
      onSubmit(payload)
    }
  }

  // Margen orientativo mientras se completa el formulario
  const precio = parseMoney(values.precio)
  const costo = parseMoney(values.costo)
  const margin = !Number.isNaN(precio) && !Number.isNaN(costo) ? precio - costo : null

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-s24">
      <div className="grid gap-s24 sm:grid-cols-2">
        <Input
          label="Nombre"
          name="nombre"
          maxLength={150}
          required
          value={values.nombre}
          onChange={handleChange}
          error={errors.nombre}
        />
        <Select
          label="Categoría"
          name="categoriaId"
          required
          placeholder="Elegí una categoría"
          options={categoryOptions}
          value={values.categoriaId}
          onChange={handleChange}
          error={errors.categoriaId}
        />
      </div>

      <Textarea
        label="Descripción"
        name="descripcion"
        rows={5}
        maxLength={5000}
        value={values.descripcion}
        onChange={handleChange}
        error={errors.descripcion}
        hint="Medidas, materiales, cuidados…"
      />

      <div className="grid gap-s24 sm:grid-cols-3">
        <Input
          label="Precio de venta"
          name="precio"
          inputMode="decimal"
          placeholder="15000,50"
          required
          value={values.precio}
          onChange={handleChange}
          error={errors.precio}
        />
        <Input
          label="Costo"
          name="costo"
          inputMode="decimal"
          placeholder="Opcional"
          value={values.costo}
          onChange={handleChange}
          error={errors.costo}
          hint={
            margin !== null
              ? `Margen: ${formatCurrency(margin)}${precio > 0 ? ` (${Math.round((margin / precio) * 100)} %)` : ''}`
              : 'Solo lo ves vos. Sirve para calcular la ganancia.'
          }
        />
        <Input
          label="Stock"
          name="stock"
          inputMode="numeric"
          value={values.stock}
          onChange={handleChange}
          error={errors.stock}
        />
      </div>

      <Checkbox
        name="destacado"
        label="Destacado (se muestra en la página de inicio)"
        checked={values.destacado}
        onChange={handleChange}
      />

      <ErrorMessage error={error} />

      <div>
        <TextButton type="submit" loading={submitting} loadingText="Guardando…">
          {isEdit ? 'Guardar cambios' : 'Crear producto'}
        </TextButton>
      </div>
    </form>
  )
}
