import { useState } from 'react'
import { LOSS_TYPES } from '../../utils/constants'
import { dateInputToApi, formatCurrency, toISODate } from '../../utils/format'
import { hasErrors, parseMoney } from '../../utils/forms'
import { validateLoss } from '../../utils/validation'
import Checkbox from '../ui/Checkbox'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import Select from '../ui/Select'
import Textarea from '../ui/Textarea'
import TextButton from '../ui/TextButton'
import ProductPicker from './ProductPicker'

const TYPE_OPTIONS = Object.entries(LOSS_TYPES).map(([value, rules]) => ({ value, label: rules.label }))

const MONTO_HINT = {
  ROTURA: 'Opcional. Si lo dejás vacío se calcula: cantidad × costo (o × precio si no tiene costo).',
  ROBO: 'Opcional. Si lo dejás vacío se calcula: cantidad × costo (o × precio si no tiene costo).',
  DEVOLUCION: 'Dinero devuelto al cliente.',
  GASTO: 'Monto del gasto (envío, materiales, comisiones…).',
  OTRO: 'Monto de la pérdida.',
}

/** Nueva pérdida: los campos cambian según el tipo (README 4.4). */
export default function LossForm({ onSubmit, onCancel, submitting = false, error }) {
  const [values, setValues] = useState({
    tipo: '',
    product: null,
    colorId: null,
    cantidad: '1',
    monto: '',
    descripcion: '',
    fecha: toISODate(),
    reponerStock: false,
  })
  const [errors, setErrors] = useState({})
  const rules = LOSS_TYPES[values.tipo]

  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }))
  const setProduct = (product) => setValues((prev) => ({ ...prev, product, colorId: null }))

  // Producto que se vende por color: el color es obligatorio si la pérdida mueve stock.
  const colors = values.product?.colores ?? []
  const byColor = colors.length > 0
  const removesStock = values.tipo === 'ROTURA' || values.tipo === 'ROBO'
  const movesStock = removesStock || (values.tipo === 'DEVOLUCION' && values.reponerStock)
  const color = colors.find((option) => option.id === values.colorId) ?? null
  const currentStock = byColor ? color?.stock : values.product?.stock

  const handleTypeChange = (event) => {
    const tipo = event.target.value
    setValues((prev) => ({
      ...prev,
      tipo,
      product: LOSS_TYPES[tipo]?.product === 'none' ? null : prev.product,
      colorId: LOSS_TYPES[tipo]?.product === 'none' ? null : prev.colorId,
      reponerStock: false,
    }))
    setErrors({})
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateLoss(
      { ...values, productoId: values.product?.id, colorRequired: byColor && movesStock },
      rules ?? {},
    )
    setErrors(validation)
    if (hasErrors(validation)) return

    const payload = { tipo: values.tipo }
    if (rules.product !== 'none' && values.product) {
      payload.productoId = values.product.id
      payload.cantidad = Number(values.cantidad)
      if (byColor && values.colorId) payload.colorId = values.colorId
    }
    if (values.monto.trim()) payload.monto = parseMoney(values.monto)
    if (values.descripcion.trim()) payload.descripcion = values.descripcion.trim()
    if (values.fecha && values.fecha !== toISODate()) payload.fecha = dateInputToApi(values.fecha)
    if (rules.restock && values.product && values.reponerStock) payload.reponerStock = true

    onSubmit(payload)
  }

  // Vista previa del efecto en stock y del monto estimado
  const qty = Number(values.cantidad) || 0
  const unitValue = values.product ? (values.product.costo ?? values.product.precio) : null
  const estimate = rules?.monto === 'optional' && values.product && !values.monto.trim() && qty > 0 ? qty * unitValue : null
  let stockEffect = null
  if (values.product && qty > 0 && (!byColor || color)) {
    const target = color ? `del color ${color.nombre}` : 'del stock'
    if (removesStock) stockEffect = `Se descuentan ${qty} ${target} (hoy: ${currentStock}).`
    if (values.tipo === 'DEVOLUCION' && values.reponerStock) {
      stockEffect = `Vuelven ${qty} al stock${color ? ` del color ${color.nombre}` : ''} (hoy: ${currentStock}).`
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-s24">
      <Select
        label="Tipo"
        required
        placeholder="Elegí el tipo"
        options={TYPE_OPTIONS}
        value={values.tipo}
        onChange={handleTypeChange}
        error={errors.tipo}
      />

      {rules && rules.product !== 'none' && (
        <div className="flex flex-col gap-s12">
          {values.product ? (
            <div className="flex flex-col gap-s6">
              <span className="text-caption uppercase text-muted">
                Producto{rules.product === 'optional' && ' (opcional)'}
              </span>
              <div className="flex items-baseline justify-between gap-s12 border-b border-ink py-1.5">
                <span>{values.product.nombre}</span>
                <button type="button" className="link text-small text-muted" onClick={() => setProduct(null)}>
                  Cambiar
                </button>
              </div>
            </div>
          ) : (
            <ProductPicker
              label={rules.product === 'optional' ? 'Producto (opcional)' : 'Producto'}
              onSelect={setProduct}
              error={errors.productoId}
            />
          )}

          {values.product && (
            <div className="flex flex-wrap gap-s24">
              {byColor && (
                <Select
                  label={movesStock ? 'Color' : 'Color (opcional)'}
                  required={movesStock}
                  placeholder="Elegí el color"
                  options={colors.map((option) => ({
                    value: String(option.id),
                    label: `${option.nombre} (stock ${option.stock})`,
                    // No se puede romper o perder lo que no hay
                    disabled: removesStock && option.stock <= 0,
                  }))}
                  value={values.colorId ? String(values.colorId) : ''}
                  onChange={(event) => set('colorId', event.target.value ? Number(event.target.value) : null)}
                  error={errors.colorId}
                  className="min-w-56"
                />
              )}
              <Input
                label="Cantidad"
                inputMode="numeric"
                value={values.cantidad}
                onChange={(event) => set('cantidad', event.target.value)}
                error={errors.cantidad}
                className="max-w-40"
              />
            </div>
          )}

          {rules.restock && values.product && (
            <Checkbox
              label="La mercadería devuelta vuelve a estar a la venta (reponer stock)"
              checked={values.reponerStock}
              onChange={(event) => set('reponerStock', event.target.checked)}
            />
          )}

          {stockEffect && <p className="text-small text-muted">{stockEffect}</p>}
        </div>
      )}

      {rules && (
        <>
          <div className="grid gap-s24 sm:grid-cols-2">
            <Input
              label={rules.monto === 'required' ? 'Monto' : 'Monto (opcional)'}
              inputMode="decimal"
              placeholder={estimate !== null ? formatCurrency(estimate) : '0,00'}
              value={values.monto}
              onChange={(event) => set('monto', event.target.value)}
              error={errors.monto}
              hint={estimate !== null ? `Se calculará ${formatCurrency(estimate)}.` : MONTO_HINT[values.tipo]}
            />
            <Input
              label="Fecha"
              type="date"
              max={toISODate()}
              value={values.fecha}
              onChange={(event) => set('fecha', event.target.value)}
            />
          </div>
          <Textarea
            label={rules.descripcionRequired ? 'Descripción' : 'Descripción (opcional)'}
            rows={2}
            maxLength={1000}
            value={values.descripcion}
            onChange={(event) => set('descripcion', event.target.value)}
            error={errors.descripcion}
          />
        </>
      )}

      <ErrorMessage error={error} />

      <div className="flex items-center justify-end gap-s24">
        <TextButton underline={false} onClick={onCancel} className="text-muted">
          Cancelar
        </TextButton>
        <TextButton type="submit" loading={submitting} loadingText="Guardando…" disabled={!rules}>
          Registrar pérdida
        </TextButton>
      </div>
    </form>
  )
}
