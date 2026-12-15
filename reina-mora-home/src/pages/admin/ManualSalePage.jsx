import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/admin/PageHeader'
import ProductPicker from '../../components/admin/ProductPicker'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Textarea from '../../components/ui/Textarea'
import TextButton from '../../components/ui/TextButton'
import TextLink from '../../components/ui/TextLink'
import { adminOrdersService } from '../../services/adminOrdersService'
import { dateInputToApi, formatCurrency, toISODate } from '../../utils/format'
import { hasErrors, parseMoney } from '../../utils/forms'
import { withColor } from '../../utils/product'
import { validateOrderCustomer, validateSaleItems } from '../../utils/validation'

const INITIAL_CUSTOMER = { clienteNombre: '', clienteTelefono: '', clienteDireccion: '', clienteEmail: '' }

/** Precio efectivo de un ítem: el especial si es válido, si no el actual (con el descuento vigente). */
function unitPrice(item) {
  const special = parseMoney(item.precioUnitario)
  return Number.isNaN(special) ? item.precio : special
}

/** Stock disponible del renglón: el del color elegido, o el del producto si no se vende por color. */
function itemStock(item) {
  if (item.colores.length === 0) return item.stock
  return item.colores.find((color) => color.id === item.colorId)?.stock ?? 0
}

let rowSequence = 0

/** Venta hecha fuera de la web: nace CONFIRMADA y descuenta stock (README 4.3). */
export default function ManualSalePage() {
  const navigate = useNavigate()
  const [customer, setCustomer] = useState(INITIAL_CUSTOMER)
  const [fecha, setFecha] = useState(toISODate())
  const [notas, setNotas] = useState('')
  const [items, setItems] = useState([])
  const [errors, setErrors] = useState({})
  const [itemErrors, setItemErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)

  const handleCustomer = (event) => setCustomer((prev) => ({ ...prev, [event.target.name]: event.target.value }))

  // Un producto con colores se puede agregar varias veces (un renglón por color).
  const addItem = (product) =>
    setItems((prev) => [
      ...prev,
      {
        key: `fila-${++rowSequence}`,
        productoId: product.id,
        colores: product.colores ?? [],
        colorId: null,
        nombre: product.nombre,
        // El backend cobra el precio con el descuento vigente si no hay precio especial
        precio: product.precioFinal ?? product.precio,
        precioLista: product.descuentoVigente ? product.precio : null,
        descuento: product.descuentoVigente ? product.descuento : null,
        stock: product.stock,
        cantidad: '1',
        precioUnitario: '',
      },
    ])

  const updateItem = (rowKey, field, value) =>
    setItems((prev) => prev.map((item) => (item.key === rowKey ? { ...item, [field]: value } : item)))

  const removeItem = (rowKey) => setItems((prev) => prev.filter((item) => item.key !== rowKey))

  const total = items.reduce((sum, item) => sum + unitPrice(item) * (Number(item.cantidad) || 0), 0)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const customerErrors = validateOrderCustomer(customer)
    const saleErrors = validateSaleItems(items.map((item) => ({ ...item, stock: itemStock(item) })))
    if (fecha > toISODate()) customerErrors.fecha = 'La fecha no puede ser futura.'
    setErrors(customerErrors)
    setItemErrors(saleErrors)
    if (hasErrors(customerErrors) || hasErrors(saleErrors)) return

    const payload = {
      clienteNombre: customer.clienteNombre.trim(),
      items: items.map((item) => ({
        productoId: item.productoId,
        ...(item.colorId && { colorId: item.colorId }),
        cantidad: Number(item.cantidad),
        ...(item.precioUnitario.trim() && { precioUnitario: parseMoney(item.precioUnitario) }),
      })),
    }
    if (customer.clienteTelefono.trim()) payload.clienteTelefono = customer.clienteTelefono.trim()
    if (customer.clienteDireccion.trim()) payload.clienteDireccion = customer.clienteDireccion.trim()
    if (customer.clienteEmail.trim()) payload.clienteEmail = customer.clienteEmail.trim().toLowerCase()
    if (notas.trim()) payload.notas = notas.trim()
    if (fecha && fecha !== toISODate()) payload.fecha = dateInputToApi(fecha)

    setSubmitting(true)
    setServerError(null)
    try {
      const created = await adminOrdersService.createManualSale(payload)
      navigate(`/admin/pedidos/${created.id}`, { state: { created: true } })
    } catch (err) {
      setServerError(err)
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Venta manual"
        description="Para ventas hechas fuera de la web (en persona, por Instagram, en una feria). Queda confirmada y descuenta el stock al guardarla."
      >
        <TextLink to="/admin/pedidos" className="text-small text-muted">
          ← Pedidos
        </TextLink>
      </PageHeader>

      <form noValidate onSubmit={handleSubmit} className="flex max-w-4xl flex-col gap-s60">
        {/* Productos */}
        <section className="flex flex-col gap-s18">
          <h2 className="text-heading-sm">Productos</h2>
          <ProductPicker
            onSelect={addItem}
            excludeIds={items.filter((item) => item.colores.length === 0).map((item) => item.productoId)}
            requireStock
            error={itemErrors._items}
          />

          {items.length > 0 && (
            <ul className="flex flex-col divide-y divide-bone border-y border-ink">
              {items.map((item) => {
                const byColor = item.colores.length > 0
                const color = item.colores.find((option) => option.id === item.colorId)
                return (
                  <li key={item.key} className="grid grid-cols-2 items-end gap-s12 py-s12 md:grid-cols-[minmax(0,1fr)_90px_140px_110px_auto]">
                    <div className="col-span-2 flex flex-col gap-s6 md:col-span-1">
                      <div>
                        <p>{withColor(item.nombre, color?.nombre)}</p>
                        <p className="text-small text-muted">
                          {formatCurrency(item.precio)}
                          {item.descuento && (
                            <>
                              {' '}
                              (<s>{formatCurrency(item.precioLista)}</s> −{item.descuento} %)
                            </>
                          )}
                          {(!byColor || color) && ` · stock ${itemStock(item)}`}
                        </p>
                      </div>
                      {byColor && (
                        <Select
                          label="Color"
                          placeholder="Elegí el color"
                          options={item.colores.map((option) => ({
                            value: String(option.id),
                            label: option.stock > 0 ? `${option.nombre} (stock ${option.stock})` : `${option.nombre} (sin stock)`,
                            disabled: option.stock <= 0,
                          }))}
                          value={item.colorId ? String(item.colorId) : ''}
                          onChange={(event) => updateItem(item.key, 'colorId', event.target.value ? Number(event.target.value) : null)}
                        />
                      )}
                    </div>
                    <Input
                      aria-label={`Cantidad de ${item.nombre}`}
                      label="Cant."
                      inputMode="numeric"
                      value={item.cantidad}
                      onChange={(event) => updateItem(item.key, 'cantidad', event.target.value)}
                    />
                    <Input
                      label="Precio especial"
                      inputMode="decimal"
                      placeholder={String(item.precio).replace('.', ',')}
                      value={item.precioUnitario}
                      onChange={(event) => updateItem(item.key, 'precioUnitario', event.target.value)}
                    />
                    <p className="pb-1.5 text-right tabular-nums">{formatCurrency(unitPrice(item) * (Number(item.cantidad) || 0))}</p>
                    <button type="button" className="link pb-1.5 text-small text-muted" onClick={() => removeItem(item.key)}>
                      Quitar
                    </button>
                    {itemErrors[item.key] && (
                      <p role="alert" className="col-span-2 text-small md:col-span-5">
                        — {itemErrors[item.key]}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <div className="flex items-baseline justify-end gap-s24 text-body-lg">
            <span>Total</span>
            <span className="min-w-32 text-right tabular-nums">{formatCurrency(total)}</span>
          </div>
        </section>

        {/* Cliente */}
        <section className="flex flex-col gap-s18">
          <h2 className="text-heading-sm">Cliente</h2>
          <div className="grid gap-s24 sm:grid-cols-2">
            <Input label="Nombre" name="clienteNombre" required maxLength={150} placeholder="Ej.: Venta en feria" value={customer.clienteNombre} onChange={handleCustomer} error={errors.clienteNombre} />
            <Input label="Teléfono (opcional)" name="clienteTelefono" type="tel" maxLength={30} value={customer.clienteTelefono} onChange={handleCustomer} error={errors.clienteTelefono} />
            <Input label="Dirección (opcional)" name="clienteDireccion" maxLength={255} value={customer.clienteDireccion} onChange={handleCustomer} error={errors.clienteDireccion} />
            <Input label="Email (opcional)" name="clienteEmail" type="email" maxLength={150} value={customer.clienteEmail} onChange={handleCustomer} error={errors.clienteEmail} />
          </div>
        </section>

        {/* Venta */}
        <section className="flex flex-col gap-s18">
          <h2 className="text-heading-sm">Datos de la venta</h2>
          <div className="grid gap-s24 sm:grid-cols-[200px_1fr]">
            <Input label="Fecha" type="date" max={toISODate()} value={fecha} onChange={(event) => setFecha(event.target.value)} error={errors.fecha} />
            <Textarea label="Notas (opcional)" rows={2} maxLength={2000} placeholder="Ej.: pagó en efectivo" value={notas} onChange={(event) => setNotas(event.target.value)} />
          </div>
        </section>

        <div className="flex flex-col items-start gap-s12">
          <ErrorMessage error={serverError} />
          <TextButton type="submit" loading={submitting} loadingText="Registrando…">
            Registrar venta
          </TextButton>
        </div>
      </form>
    </>
  )
}
