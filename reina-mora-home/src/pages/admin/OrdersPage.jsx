import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DataTable from '../../components/admin/DataTable'
import OrderStatusActions from '../../components/admin/OrderStatusActions'
import OrderStatusText from '../../components/admin/OrderStatusText'
import PageHeader from '../../components/admin/PageHeader'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import Pagination from '../../components/ui/Pagination'
import Select from '../../components/ui/Select'
import TextLink from '../../components/ui/TextLink'
import { useRefreshPending } from '../../hooks/useAdminOutlet'
import { useFetch } from '../../hooks/useFetch'
import { adminOrdersService } from '../../services/adminOrdersService'
import { ORDER_ORIGIN } from '../../utils/constants'
import { cn } from '../../utils/cn'
import { formatCurrency, formatDate } from '../../utils/format'

const PAGE_SIZE = 20
const DEFAULT_STATUS = 'PENDIENTE'

const STATUS_TABS = [
  { value: 'PENDIENTE', label: 'Pendientes' },
  { value: 'CONFIRMADO', label: 'Confirmados' },
  { value: 'ENTREGADO', label: 'Entregados' },
  { value: 'CANCELADO', label: 'Cancelados' },
  { value: 'TODOS', label: 'Todos' },
]

const ORIGIN_OPTIONS = Object.entries(ORDER_ORIGIN).map(([value, { label }]) => ({ value, label }))

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const refreshPending = useRefreshPending()

  const status = searchParams.get('estado') ?? DEFAULT_STATUS
  const filters = {
    estado: status === 'TODOS' ? '' : status,
    origen: searchParams.get('origen') ?? '',
    desde: searchParams.get('desde') ?? '',
    hasta: searchParams.get('hasta') ?? '',
    buscar: searchParams.get('buscar') ?? '',
  }
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  const [searchText, setSearchText] = useState(filters.buscar)
  const searchTimer = useRef(null)
  useEffect(() => () => clearTimeout(searchTimer.current), [])

  const orders = useFetch(
    ({ signal }) => adminOrdersService.list({ ...filters, page, limit: PAGE_SIZE }, { signal }),
    [filters, page],
  )

  const setParam = (key, value, options) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setSearchParams(next, options)
  }

  const setStatus = (value) => setParam('estado', value === DEFAULT_STATUS ? '' : value)

  const handleSearch = (event) => {
    const value = event.target.value
    setSearchText(value)
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => setParam('buscar', value.trim(), { replace: true }), 400)
  }

  const handlePage = (nextPage) => {
    const next = new URLSearchParams(searchParams)
    if (nextPage > 1) next.set('page', String(nextPage))
    else next.delete('page')
    setSearchParams(next)
  }

  // Tras cambiar el estado: actualiza la fila (queda visible hasta recargar) y el contador del menú
  const handleChanged = (updated) => {
    orders.setData((prev) =>
      prev ? { ...prev, data: prev.data.map((order) => (order.id === updated.id ? { ...order, ...updated, cantidadItems: order.cantidadItems } : order)) } : prev,
    )
    refreshPending()
  }

  const rows = orders.data?.data ?? []
  const meta = orders.data?.meta
  const hasExtraFilters = Boolean(filters.origen || filters.desde || filters.hasta || filters.buscar)

  const columns = [
    {
      key: 'codigo',
      header: 'Pedido',
      render: (order) => (
        <Link to={`/admin/pedidos/${order.id}`} className="font-mono underline underline-offset-4 hover:text-mist">
          {order.codigo}
        </Link>
      ),
    },
    {
      key: 'fecha',
      header: 'Fecha',
      render: (order) => <span className="whitespace-nowrap text-muted">{formatDate(order.createdAt, { withTime: true })}</span>,
    },
    {
      key: 'cliente',
      header: 'Cliente',
      render: (order) => (
        <div>
          <p>{order.clienteNombre}</p>
          {order.clienteTelefono && <p className="text-small text-muted">{order.clienteTelefono}</p>}
        </div>
      ),
    },
    { key: 'cantidadItems', header: 'Ítems', align: 'right' },
    { key: 'total', header: 'Total', align: 'right', render: (order) => formatCurrency(order.total) },
    { key: 'origen', header: 'Origen', render: (order) => <span className="text-small text-muted">{ORDER_ORIGIN[order.origen]?.label}</span> },
    { key: 'estado', header: 'Estado', render: (order) => <OrderStatusText estado={order.estado} /> },
    {
      key: 'acciones',
      header: '',
      align: 'right',
      render: (order) => <OrderStatusActions order={order} onChanged={handleChanged} compact />,
    },
  ]

  return (
    <>
      <PageHeader
        title="Pedidos"
        description="Cuando recibas el pago por WhatsApp, marcá el pedido como “Pago recibido” para registrar la venta."
        actions={
          <TextLink to="/admin/ventas/nueva" uppercase>
            Venta manual
          </TextLink>
        }
      />

      <nav aria-label="Estado" className="mb-s24 flex flex-wrap gap-x-s24 gap-y-s6 text-body">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatus(tab.value)}
            aria-current={status === tab.value ? 'page' : undefined}
            className={cn(
              'cursor-pointer transition-colors hover:text-mist',
              status === tab.value ? 'underline decoration-1 underline-offset-4' : 'text-muted',
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="mb-s30 grid gap-s18 sm:grid-cols-2 lg:grid-cols-4">
        <Input type="search" label="Buscar" placeholder="Código, nombre o teléfono" value={searchText} onChange={handleSearch} />
        <Select
          label="Origen"
          placeholder="Todos"
          options={ORIGIN_OPTIONS}
          value={filters.origen}
          onChange={(event) => setParam('origen', event.target.value)}
        />
        <Input label="Desde" type="date" value={filters.desde} max={filters.hasta || undefined} onChange={(event) => setParam('desde', event.target.value)} />
        <Input label="Hasta" type="date" value={filters.hasta} min={filters.desde || undefined} onChange={(event) => setParam('hasta', event.target.value)} />
      </div>

      {hasExtraFilters && (
        <button
          type="button"
          className="link mb-s18 text-small"
          onClick={() => {
            setSearchText('')
            setSearchParams(status === DEFAULT_STATUS ? {} : { estado: status })
          }}
        >
          Limpiar filtros
        </button>
      )}

      {meta && <p className="mb-s12 text-small text-muted">{meta.total} {meta.total === 1 ? 'pedido' : 'pedidos'}</p>}

      {orders.error ? (
        <ErrorMessage error={orders.error} onRetry={orders.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          loading={orders.loading}
          minWidth={900}
          empty={status === DEFAULT_STATUS && !hasExtraFilters ? 'No hay pedidos pendientes.' : 'No hay pedidos con estos filtros.'}
        />
      )}

      <Pagination className="mt-s30" page={meta?.page ?? page} totalPages={meta?.totalPages} onChange={handlePage} />
    </>
  )
}
