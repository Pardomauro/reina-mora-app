import { useState } from 'react'
import { formatCurrency } from '../../utils/format'
import { hasErrors, parseMoney, pickChanged } from '../../utils/forms'
import { validateColors, validateProduct } from '../../utils/validation'
import Checkbox from '../ui/Checkbox'
import { newColorRow, toColorRows } from '../../utils/product'
import ColorsEditor from './ColorsEditor'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Textarea from '../ui/Textarea'
import TextButton from '../ui/TextButton'

const toText = (value) => (value === null || value === undefined ? '' : String(value))

/** Fila del editor → color para la API (README backend 7.2). */
const toColorPayload = (row) => ({
  ...(row.id && { id: row.id }),
  nombre: row.nombre.trim(),
  ...(row.hex && { hex: row.hex.toUpperCase() }),
  stock: Number(row.stock),
})

/** ¿La lista editada es igual a la guardada? (mismo orden, nombres, muestras y stock) */
const sameColors = (saved, edited) =>
  saved.length === edited.length &&
  saved.every(
    (color, i) =>
      color.id === edited[i].id &&
      color.nombre === edited[i].nombre &&
      (color.hex ?? undefined) === edited[i].hex &&
      color.stock === edited[i].stock,
  )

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
  const [byColor, setByColor] = useState((product?.colores?.length ?? 0) > 0)
  const [colors, setColors] = useState(() => toColorRows(product?.colores))
  const [colorErrors, setColorErrors] = useState({})
  const colorStockTotal = colors.reduce((acc, color) => acc + (Number(color.stock) || 0), 0)

  const toggleByColor = (event) => {
    const { checked } = event.target
    setByColor(checked)
    if (checked && colors.length === 0) setColors([newColorRow()])
  }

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
    // Con colores el stock es la suma: no se valida ni se envía el campo general.
    const validation = validateProduct(byColor ? { ...values, stock: '' } : values)
    const colorValidation = byColor ? validateColors(colors) : {}
    setErrors(validation)
    setColorErrors(colorValidation)
    if (hasErrors(validation) || hasErrors(colorValidation)) return

    const payload = {
      categoriaId: Number(values.categoriaId),
      nombre: values.nombre.trim(),
      descripcion: values.descripcion.trim() || null,
      precio: parseMoney(values.precio),
      costo: values.costo.trim() ? parseMoney(values.costo) : null,
      destacado: values.destacado,
      ...(!byColor && { stock: values.stock.trim() ? Number(values.stock) : 0 }),
    }
    const colores = byColor ? colors.map(toColorPayload) : []

    if (isEdit) {
      const changes = pickChanged({ ...product, categoriaId: product.categoriaId ?? product.categoria?.id }, payload)
      // La lista de colores se envía completa, solo si cambió.
      if (!sameColors(product.colores ?? [], colores)) changes.colores = colores
      onSubmit(changes)
    } else {
      if (payload.descripcion === null) delete payload.descripcion
      if (payload.costo === null) delete payload.costo
      if (colores.length > 0) payload.colores = colores
      onSubmit(payload)
    }
  }

  // Margen orientativo mientras se completa el formulario
  const precio = parseMoney(values.precio)
  const costo = parseMoney(values.costo)
  const margin = !Number.isNaN(precio) && !Number.isNaN(costo) ? precio - costo : null

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-s24">
      <div className="grid grid-cols-1 gap-s24 sm:grid-cols-2">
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

      <div className="grid grid-cols-1 gap-s24 sm:grid-cols-3">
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
          value={byColor ? String(colorStockTotal) : values.stock}
          onChange={handleChange}
          readOnly={byColor}
          inputClassName={byColor ? 'bg-bone text-muted' : undefined}
          error={errors.stock}
          hint={byColor ? 'Suma de los colores.' : undefined}
        />
      </div>

      <fieldset className="flex flex-col gap-s18 border-t border-line pt-s24">
        <legend className="sr-only">Colores</legend>
        <Checkbox
          name="porColor"
          label="Se vende por color (cada color con su propio stock, mismo precio)"
          checked={byColor}
          onChange={toggleByColor}
        />
        {byColor && <ColorsEditor colors={colors} onChange={setColors} errors={colorErrors} />}
        {!byColor && (product?.colores?.length ?? 0) > 0 && (
          <p className="text-small text-muted">
            Al guardar, el producto deja de venderse por color y su stock pasa a ser el del campo Stock.
          </p>
        )}
      </fieldset>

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
