import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import DataTable from '../../components/admin/DataTable'
import LossEditForm from '../../components/admin/LossEditForm'
import LossForm from '../../components/admin/LossForm'
import Notice from '../../components/admin/Notice'
import PageHeader from '../../components/admin/PageHeader'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Pagination from '../../components/ui/Pagination'
import Select from '../../components/ui/Select'
import TextButton from '../../components/ui/TextButton'
import { useFetch } from '../../hooks/useFetch'
import { adminLossesService } from '../../services/adminLossesService'
import { LOSS_TYPES } from '../../utils/constants'
import { formatCurrency, formatDate } from '../../utils/format'
import { withColor } from '../../utils/product'

const PAGE_SIZE = 20
const TYPE_OPTIONS = Object.entries(LOSS_TYPES).map(([value, rules]) => ({ value, label: rules.label }))

function stockText(adjustment) {
  if (!adjustment) return <span className="text-muted">—</span>
  return adjustment > 0 ? `+${adjustment}` : `−${Math.abs(adjustment)}`
}

function deleteMessage(loss) {
  if (!loss) return null
  const base = `${LOSS_TYPES[loss.tipo]?.label} por ${formatCurrency(loss.monto)} del ${formatDate(loss.fecha)}.`
  const name = withColor(loss.producto?.nombre, loss.color?.nombre)
  if (loss.ajusteStock < 0) return `${base} Se devuelven ${Math.abs(loss.ajusteStock)} unidades al stock de "${name}".`
  if (loss.ajusteStock > 0) return `${base} Se descuentan ${loss.ajusteStock} unidades del stock de "${name}".`
  return `${base} No afecta el stock.`
}

export default function LossesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = {
    tipo: searchParams.get('tipo') ?? '',
    desde: searchParams.get('desde') ?? '',
    hasta: searchParams.get('hasta') ?? '',
  }
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  const losses = useFetch(({ signal }) => adminLossesService.list({ ...filters, page, limit: PAGE_SIZE }, { signal }), [filters, page])

  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [notice, setNotice] = useState(null)

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setSearchParams(next)
  }

  const handlePage = (nextPage) => {
    const next = new URLSearchParams(searchParams)
    if (nextPage > 1) next.set('page', String(nextPage))
    else next.delete('page')
    setSearchParams(next)
  }

  /** Ejecuta una acción con estado de guardado y error compartidos. */
  const run = async (action) => {
    setSaving(true)
    setActionError(null)
    try {
      await action()
    } catch (err) {
      setActionError(err)
    } finally {
      setSaving(false)
    }
  }

  const handleCreate = (payload) =>
    run(async () => {
      const created = await adminLossesService.create(payload)
      setCreating(false)
      setNotice(`Se registró la pérdida por ${formatCurrency(created.monto)}.`)
      losses.reload()
    })

  const handleEdit = (payload) =>
    run(async () => {
      if (Object.keys(payload).length > 0) {
        const updated = await adminLossesService.update(editing.id, payload)
        losses.setData((prev) => (prev ? { ...prev, data: prev.data.map((loss) => (loss.id === updated.id ? updated : loss)) } : prev))
        setNotice('Cambios guardados.')
      }
      setEditing(null)
    })

  const handleDelete = () =>
    run(async () => {
      await adminLossesService.remove(deleting.id)
      setDeleting(null)
      setNotice('Pérdida eliminada.')
      losses.reload()
    })

  const openModal = (setter, value) => {
    setActionError(null)
    setter(value)
  }

  const rows = losses.data?.data ?? []
  const meta = losses.data?.meta
  const hasFilters = Boolean(filters.tipo || filters.desde || filters.hasta)

  const columns = [
    { key: 'fecha', header: 'Fecha', render: (loss) => <span className="whitespace-nowrap">{formatDate(loss.fecha)}</span> },
    { key: 'tipo', header: 'Tipo', render: (loss) => LOSS_TYPES[loss.tipo]?.label ?? loss.tipo },
    {
      key: 'producto',
      header: 'Producto',
      render: (loss) =>
        loss.producto ? (
          <span>
            <Link to={`/admin/productos/${loss.producto.id}`} className="hover:text-mist">
              {withColor(loss.producto.nombre, loss.color?.nombre)}
            </Link>
            {loss.cantidad ? <span className="text-muted"> × {loss.cantidad}</span> : null}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    { key: 'ajusteStock', header: 'Stock', align: 'right', render: (loss) => stockText(loss.ajusteStock) },
    { key: 'monto', header: 'Monto', align: 'right', render: (loss) => formatCurrency(loss.monto) },
    {
      key: 'descripcion',
      header: 'Descripción',
      render: (loss) => (
        <span className="line-clamp-2 max-w-xs text-small text-muted" title={loss.descripcion ?? undefined}>
          {loss.descripcion || '—'}
        </span>
      ),
    },
    { key: 'registradaPor', header: 'Cargó', render: (loss) => <span className="text-small text-muted">{loss.registradaPor?.nombre ?? '—'}</span> },
    {
      key: 'acciones',
      header: '',
      align: 'right',
      render: (loss) => (
        <div className="flex justify-end gap-s18 text-small">
          <button type="button" className="link" onClick={() => openModal(setEditing, loss)}>
            Editar
          </button>
          <button type="button" className="link text-muted" onClick={() => openModal(setDeleting, loss)}>
            Borrar
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Pérdidas"
        description="Roturas, robos, devoluciones y gastos. Se restan de la ganancia en el resumen."
        actions={<TextButton onClick={() => openModal(setCreating, true)}>Nueva pérdida</TextButton>}
      />

      <Notice onClose={() => setNotice(null)} className="mb-s24">
        {notice}
      </Notice>

      <div className="mb-s30 grid gap-s18 sm:grid-cols-3 lg:max-w-3xl">
        <Select label="Tipo" placeholder="Todos" options={TYPE_OPTIONS} value={filters.tipo} onChange={(event) => setParam('tipo', event.target.value)} />
        <Input label="Desde" type="date" value={filters.desde} max={filters.hasta || undefined} onChange={(event) => setParam('desde', event.target.value)} />
        <Input label="Hasta" type="date" value={filters.hasta} min={filters.desde || undefined} onChange={(event) => setParam('hasta', event.target.value)} />
      </div>

      {hasFilters && (
        <button type="button" className="link mb-s18 text-small" onClick={() => setSearchParams({})}>
          Limpiar filtros
        </button>
      )}

      {losses.error ? (
        <ErrorMessage error={losses.error} onRetry={losses.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          loading={losses.loading}
          minWidth={900}
          empty={hasFilters ? 'No hay pérdidas con estos filtros.' : 'Todavía no registraste pérdidas.'}
        />
      )}

      <Pagination className="mt-s30" page={meta?.page ?? page} totalPages={meta?.totalPages} onChange={handlePage} />

      <Modal open={creating} onClose={() => !saving && setCreating(false)} title="Nueva pérdida">
        {creating && <LossForm onSubmit={handleCreate} onCancel={() => setCreating(false)} submitting={saving} error={actionError} />}
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => !saving && setEditing(null)} title="Editar pérdida">
        {editing && (
          <LossEditForm key={editing.id} loss={editing} onSubmit={handleEdit} onCancel={() => setEditing(null)} submitting={saving} error={actionError} />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Borrar pérdida"
        message={deleteMessage(deleting)}
        confirmLabel="Borrar"
        loading={saving}
        error={actionError}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
