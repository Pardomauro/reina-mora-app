import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DataTable from '../../components/admin/DataTable'
import PageHeader from '../../components/admin/PageHeader'
import StatusText from '../../components/admin/StatusText'
import ProductImage from '../../components/store/ProductImage'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import Pagination from '../../components/ui/Pagination'
import Select from '../../components/ui/Select'
import TextLink from '../../components/ui/TextLink'
import { useFetch } from '../../hooks/useFetch'
import { adminCategoriesService } from '../../services/adminCategoriesService'
import { adminProductsService } from '../../services/adminProductsService'
import { cn } from '../../utils/cn'
import { formatCurrency } from '../../utils/format'
import { getMainImage } from '../../utils/product'

const PAGE_SIZE = 20
const FILTER_KEYS = ['buscar', 'categoriaId', 'activo', 'destacado', 'sinStock', 'conDescuento']

const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Activos' },
  { value: 'false', label: 'Inactivos' },
]
const FEATURED_OPTIONS = [
  { value: 'true', label: 'Destacados' },
  { value: 'false', label: 'No destacados' },
]
const STOCK_OPTIONS = [{ value: 'true', label: 'Sin stock' }]
const DISCOUNT_OPTIONS = [{ value: 'true', label: 'Con descuento' }]

/** Margen con el precio que se cobra hoy (con el descuento vigente, si hay). */
function margin(product) {
  if (product.costo === null || product.costo === undefined) return null
  return (product.precioFinal ?? product.precio) - product.costo
}

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']))
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  const [searchText, setSearchText] = useState(filters.buscar)
  const searchTimer = useRef(null)
  useEffect(() => () => clearTimeout(searchTimer.current), [])

  const categories = useFetch(({ signal }) => adminCategoriesService.list({ signal }), [])
  const products = useFetch(
    ({ signal }) => adminProductsService.list({ ...filters, page, limit: PAGE_SIZE }, { signal }),
    [filters, page],
  )

  const setFilter = (key, value, options) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setSearchParams(next, options)
  }

  const handleSearch = (event) => {
    const value = event.target.value
    setSearchText(value)
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => setFilter('buscar', value.trim(), { replace: true }), 400)
  }

  const handlePage = (nextPage) => {
    const next = new URLSearchParams(searchParams)
    if (nextPage > 1) next.set('page', String(nextPage))
    else next.delete('page')
    setSearchParams(next)
  }

  const clearFilters = () => {
    setSearchText('')
    setSearchParams({})
  }

  const rows = products.data?.data ?? []
  const meta = products.data?.meta
  const hasFilters = FILTER_KEYS.some((key) => filters[key])
  const categoryOptions = (categories.data ?? []).map((category) => ({
    value: String(category.id),
    label: category.activa ? category.nombre : `${category.nombre} (inactiva)`,
  }))

  const columns = [
    {
      key: 'imagen',
      header: '',
      className: 'w-14',
      render: (product) => (
        <Link to={`/admin/productos/${product.id}`} className="block w-10" tabIndex={-1} aria-hidden="true">
          <ProductImage src={getMainImage(product)} alt="" />
        </Link>
      ),
    },
    {
      key: 'nombre',
      header: 'Producto',
      render: (product) => (
        <div>
          <Link to={`/admin/productos/${product.id}`} className="hover:text-mist">
            {product.nombre}
          </Link>
          {product.destacado && <p className="text-caption uppercase text-muted">Destacado</p>}
        </div>
      ),
    },
    { key: 'categoria', header: 'Categoría', render: (product) => <span className="text-muted">{product.categoria?.nombre}</span> },
    { key: 'precio', header: 'Precio', align: 'right', render: (product) => formatCurrency(product.precio) },
    {
      key: 'descuento',
      header: 'Desc.',
      align: 'right',
      render: (product) =>
        product.descuento ? (
          <Link
            to="/admin/descuentos"
            className={cn('whitespace-nowrap hover:text-mist', !product.descuentoVigente && 'text-muted line-through')}
            title={product.descuentoVigente ? `Precio final ${formatCurrency(product.precioFinal)}` : 'Vencido'}
          >
            −{product.descuento} %
          </Link>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'costo',
      header: 'Costo',
      align: 'right',
      render: (product) => (product.costo === null || product.costo === undefined ? <span className="text-muted">—</span> : formatCurrency(product.costo)),
    },
    {
      key: 'margen',
      header: 'Margen',
      align: 'right',
      render: (product) => {
        const value = margin(product)
        return value === null ? <span className="text-muted">—</span> : formatCurrency(value)
      },
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      render: (product) => (
        <div>
          {product.stock <= 0 ? <span className="underline underline-offset-4">0</span> : product.stock}
          {product.colores?.length > 0 && (
            <p className="max-w-48 text-caption text-muted">
              {product.colores.map((color) => `${color.nombre} ${color.stock}`).join(' · ')}
            </p>
          )}
        </div>
      ),
    },
    { key: 'estado', header: 'Estado', render: (product) => <StatusText active={product.activo} /> },
    {
      key: 'acciones',
      header: '',
      align: 'right',
      render: (product) => (
        <TextLink to={`/admin/productos/${product.id}`} className="text-small">
          Editar
        </TextLink>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Productos"
        description={meta ? `${meta.total} ${meta.total === 1 ? 'producto' : 'productos'}` : undefined}
        actions={
          <TextLink to="/admin/productos/nuevo" uppercase>
            Nuevo producto
          </TextLink>
        }
      />

      <div className="mb-s30 grid gap-s18 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <Input type="search" label="Buscar" placeholder="Nombre del producto" value={searchText} onChange={handleSearch} />
        <Select
          label="Categoría"
          placeholder="Todas"
          options={categoryOptions}
          value={filters.categoriaId}
          onChange={(event) => setFilter('categoriaId', event.target.value)}
        />
        <Select
          label="Estado"
          placeholder="Todos"
          options={ACTIVE_OPTIONS}
          value={filters.activo}
          onChange={(event) => setFilter('activo', event.target.value)}
        />
        <Select
          label="Destacado"
          placeholder="Todos"
          options={FEATURED_OPTIONS}
          value={filters.destacado}
          onChange={(event) => setFilter('destacado', event.target.value)}
        />
        <Select
          label="Stock"
          placeholder="Todos"
          options={STOCK_OPTIONS}
          value={filters.sinStock}
          onChange={(event) => setFilter('sinStock', event.target.value)}
        />
        <Select
          label="Descuento"
          placeholder="Todos"
          options={DISCOUNT_OPTIONS}
          value={filters.conDescuento}
          onChange={(event) => setFilter('conDescuento', event.target.value)}
        />
      </div>

      {hasFilters && (
        <button type="button" className="link mb-s18 text-small" onClick={clearFilters}>
          Limpiar filtros
        </button>
      )}

      {products.error ? (
        <ErrorMessage error={products.error} onRetry={products.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          loading={products.loading}
          minWidth={920}
          empty={hasFilters ? 'Ningún producto coincide con los filtros.' : 'Todavía no hay productos. Creá el primero.'}
        />
      )}

      <Pagination className="mt-s30" page={meta?.page ?? page} totalPages={meta?.totalPages} onChange={handlePage} />
    </>
  )
}
