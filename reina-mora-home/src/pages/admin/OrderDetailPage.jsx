import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import DataTable from '../../components/admin/DataTable'
import Notice from '../../components/admin/Notice'
import OrderCustomerForm from '../../components/admin/OrderCustomerForm'
import OrderStatusActions from '../../components/admin/OrderStatusActions'
import OrderStatusText from '../../components/admin/OrderStatusText'
import PageHeader from '../../components/admin/PageHeader'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Loader from '../../components/ui/Loader'
import Textarea from '../../components/ui/Textarea'
import TextButton from '../../components/ui/TextButton'
import TextLink from '../../components/ui/TextLink'
import { useRefreshPending } from '../../hooks/useAdminOutlet'
import { useFetch } from '../../hooks/useFetch'
import { adminOrdersService } from '../../services/adminOrdersService'
import { ORDER_ORIGIN, SHIPPING_METHOD } from '../../utils/constants'
import { formatCurrency, formatDate } from '../../utils/format'
import { whatsappLink } from '../../utils/phone'

const round2 = (value) => Math.round(value * 100) / 100
const IS_SALE = ['CONFIRMADO', 'ENTREGADO']

export default function OrderDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const refreshPending = useRefreshPending()
  const { data: order, loading, error, reload, setData } = useFetch(({ signal }) => adminOrdersService.get(id, { signal }), [id])
  const [notice, setNotice] = useState(location.state?.created ? 'Venta registrada. El stock ya se descontó.' : null)

  const backLink = (
    <TextLink to="/admin/pedidos" className="text-small text-muted">
      ← Pedidos
    </TextLink>
  )

  if (error) {
    return (
      <>
        <PageHeader title="Pedido">{backLink}</PageHeader>
        <ErrorMessage error={error} onRetry={error.status === 404 ? undefined : reload} />
      </>
    )
  }
  if (loading && order?.id !== Number(id)) return <Loader fullPage />
  if (!order) return <Loader fullPage />

  /** Las respuestas de cambios pueden no traer `items`: se conservan los que había. */
  const merge = (updated) => setData((prev) => ({ ...prev, ...updated, items: updated.items ?? prev.items }))

  const handleStatusChanged = (updated) => {
    merge(updated)
    refreshPending()
    setNotice(
      updated.estado === 'CONFIRMADO'
        ? 'Venta registrada: se descontó el stock y la ganancia ya cuenta en el resumen.'
        : updated.estado === 'CANCELADO'
          ? 'El pedido quedó cancelado.'
          : 'El pedido quedó como entregado.',
    )
  }

  return (
    <>
      <PageHeader
        title={<span className="font-mono">{order.codigo}</span>}
        documentTitle={`Pedido ${order.codigo}`}
        actions={<OrderStatusActions order={order} onChanged={handleStatusChanged} />}>
        {backLink}
      </PageHeader>

      <Notice onClose={() => setNotice(null)} className="mb-s30">
        {notice}
      </Notice>

      <div className="grid gap-s60 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-s60">
          <OrderItems order={order} />
          <NotesEditor key={order.id} order={order} onSaved={merge} />
        </div>

        <aside className="flex flex-col gap-s36">
          <section className="flex flex-col gap-s12">
            <h2 className="text-caption uppercase text-muted">Estado</h2>
            <OrderStatusText estado={order.estado} className="text-body-lg" />
            <dl className="grid grid-cols-[auto_1fr] gap-x-s18 gap-y-s6 text-body">
              <dt className="text-muted">Origen</dt>
              <dd>{ORDER_ORIGIN[order.origen]?.label}</dd>
              <dt className="text-muted">Pedido</dt>
              <dd>{formatDate(order.createdAt, { withTime: true })}</dd>
              <dt className="text-muted">Venta</dt>
              <dd>{order.fechaConfirmacion ? formatDate(order.fechaConfirmacion, { withTime: true }) : '—'}</dd>
            </dl>
          </section>

          <CustomerSection order={order} onSaved={merge} />
        </aside>
      </div>
    </>
  )
}

/** Productos con precios congelados, costo y ganancia del pedido. */
function OrderItems({ order }) {
  const items = order.items ?? []
  const withCost = items.filter((item) => item.costoUnitario !== null && item.costoUnitario !== undefined)
  const missingCost = items.length - withCost.length
  const totalCost = round2(withCost.reduce((sum, item) => sum + item.costoUnitario * item.cantidad, 0))
  // El envío se cobra pero no es venta de productos: no entra en la ganancia
  const shippingCost = order.costoEnvio ?? 0
  const profit = round2(order.total - shippingCost - totalCost)
  const isSale = IS_SALE.includes(order.estado)

  const columns = [
    {
      key: 'producto',
      header: 'Producto',
      render: (item) => (
        <div>
          {item.productoId ? (
            <Link to={`/admin/productos/${item.productoId}`} className="hover:text-mist">
              {item.nombreProducto}
            </Link>
          ) : (
            item.nombreProducto
          )}
          {item.nombreColor && <p className="text-small text-muted">Color: {item.nombreColor}</p>}
        </div>
      ),
    },
    { key: 'cantidad', header: 'Cant.', align: 'right' },
    {
      key: 'precioUnitario',
      header: 'Precio',
      align: 'right',
      render: (item) =>
        item.descuento && item.precioLista ? (
          <span className="inline-flex flex-col items-end">
            <span>
              <span className="sr-only">Precio con descuento: </span>
              {formatCurrency(item.precioUnitario)}
            </span>
            <span className="text-caption text-muted">
              <s>
                <span className="sr-only">Antes: </span>
                {formatCurrency(item.precioLista)}
              </s>{' '}
              −{item.descuento} %
            </span>
          </span>
        ) : (
          formatCurrency(item.precioUnitario)
        ),
    },
    {
      key: 'costoUnitario',
      header: 'Costo',
      align: 'right',
      render: (item) => (item.costoUnitario === null || item.costoUnitario === undefined ? <span className="text-muted">—</span> : formatCurrency(item.costoUnitario)),
    },
    { key: 'subtotal', header: 'Subtotal', align: 'right', render: (item) => formatCurrency(item.subtotal) },
  ]

  return (
    <section className="flex flex-col gap-s18">
      <h2 className="text-heading-sm">Productos</h2>
      <DataTable columns={columns} rows={items} minWidth={520} />
      <p className="text-caption text-muted">Precios (con el descuento que tenían) y costos tomados al momento del pedido.</p>

      <dl className="ml-auto grid w-full max-w-xs grid-cols-[1fr_auto] gap-y-s6 text-body tabular-nums">
        {order.metodoEnvio && (
          <>
            <dt className="text-muted">Productos</dt>
            <dd className="text-right text-muted">{formatCurrency(round2(order.total - shippingCost))}</dd>
            <dt className="text-muted">Envío</dt>
            <dd className="text-right text-muted">{shippingCost > 0 ? formatCurrency(shippingCost) : 'Sin costo'}</dd>
          </>
        )}
        <dt>Total</dt>
        <dd className="text-right text-body-lg">{formatCurrency(order.total)}</dd>
        <dt className="text-muted">Costo{order.metodoEnvio ? ' de productos' : ''}</dt>
        <dd className="text-right text-muted">{formatCurrency(totalCost)}</dd>
        <dt className="border-t border-ink pt-s6">{isSale ? 'Ganancia' : 'Ganancia estimada'}</dt>
        <dd className="border-t border-ink pt-s6 text-right">{formatCurrency(profit)}</dd>
      </dl>

      {missingCost > 0 && (
        <p className="text-small">
          — {missingCost === 1 ? 'Un producto no tiene' : `${missingCost} productos no tienen`} costo cargado: la ganancia está
          sobreestimada.
        </p>
      )}
      {order.estado === 'CANCELADO' && <p className="text-small text-muted">Este pedido no cuenta como venta.</p>}
      {order.estado === 'PENDIENTE' && (
        <p className="text-small text-muted">Todavía no cuenta como venta: marcalo como “Pago recibido” cuando te paguen.</p>
      )}
    </section>
  )
}

function CustomerSection({ order, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const whatsapp = whatsappLink(order.clienteTelefono)

  const handleSubmit = async (payload) => {
    if (Object.keys(payload).length === 0) {
      setEditing(false)
      return
    }
    setSaving(true)
    setError(null)
    try {
      onSaved(await adminOrdersService.update(order.id, payload))
      setEditing(false)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="flex flex-col gap-s12">
      <div className="flex items-baseline justify-between">
        <h2 className="text-caption uppercase text-muted">Cliente</h2>
        {!editing && (
          <button type="button" className="link text-small" onClick={() => setEditing(true)}>
            Editar
          </button>
        )}
      </div>

      {editing ? (
        <OrderCustomerForm
          order={order}
          onSubmit={handleSubmit}
          onCancel={() => {
            setError(null)
            setEditing(false)
          }}
          submitting={saving}
          error={error}
        />
      ) : (
        <div className="flex flex-col gap-s6 text-body">
          <p className="text-body-lg">{order.clienteNombre}</p>
          {order.clienteTelefono && (
            <p>
              {order.clienteTelefono}
              {whatsapp && (
                <>
                  {' · '}
                  <TextLink href={whatsapp} target="_blank" rel="noreferrer">
                    WhatsApp
                  </TextLink>
                </>
              )}
            </p>
          )}
          {order.metodoEnvio && (
            <p>
              <span className="text-muted">Entrega: </span>
              {SHIPPING_METHOD[order.metodoEnvio] ?? order.metodoEnvio}
              {order.metodoEnvio === 'RETIRO' && (
                <span className="text-small text-muted"> · mandale la ubicación por WhatsApp</span>
              )}
            </p>
          )}
          {order.clienteDireccion && <p>{order.clienteDireccion}</p>}
        </div>
      )}
    </section>
  )
}

/** Notas internas (solo las ve el admin). */
function NotesEditor({ order, onSaved }) {
  const [notes, setNotes] = useState(order.notas ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)
  const changed = notes !== (order.notas ?? '')

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      const trimmed = notes.trim()
      onSaved(await adminOrdersService.update(order.id, { notas: trimmed }))
      setNotes(trimmed)
      setSaved(true)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="flex flex-col gap-s12">
      <Textarea
        label="Notas internas"
        rows={3}
        maxLength={2000}
        placeholder="Ej.: pagó por transferencia, retira el sábado…"
        value={notes}
        onChange={(event) => {
          setNotes(event.target.value)
          setSaved(false)
        }}
        hint="Solo las ves vos."
      />
      <ErrorMessage error={error} />
      <div className="flex items-center gap-s18">
        <TextButton onClick={save} loading={saving} loadingText="Guardando…" disabled={!changed}>
          Guardar notas
        </TextButton>
        {saved && !changed && <span className="text-small text-muted">Guardado.</span>}
      </div>
    </section>
  )
}
