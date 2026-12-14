import { useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import DataTable from '../../components/admin/DataTable'
import Notice from '../../components/admin/Notice'
import PageHeader from '../../components/admin/PageHeader'
import ProductImage from '../../components/store/ProductImage'
import Checkbox from '../../components/ui/Checkbox'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import Pagination from '../../components/ui/Pagination'
import Select from '../../components/ui/Select'
import TextButton from '../../components/ui/TextButton'
import { useDebounce } from '../../hooks/useDebounce'
import { useFetch } from '../../hooks/useFetch'
import { adminCategoriesService } from '../../services/adminCategoriesService'
import { adminDiscountsService } from '../../services/adminDiscountsService'
import { adminProductsService } from '../../services/adminProductsService'
import { DISCOUNT_MAX, DISCOUNT_MIN } from '../../utils/constants'
import { formatCurrency, formatDay, toISODate } from '../../utils/format'
import { hasErrors } from '../../utils/forms'
import { applyDiscount, getMainImage } from '../../utils/product'
import { validateDiscount } from '../../utils/validation'

const PAGE_SIZE = 20
const INITIAL_FORM = { porcentaje: '', hasta: '', alcance: 'seleccion' }
const SCOPE_OPTIONS = [
  { value: 'seleccion', label: 'Productos elegidos' },
  { value: 'todos', label: 'Todos los productos activos' },
]

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const emptyCell = <span className="text-muted">—</span>

/** Porcentaje del formulario si es válido; si no, null (para la vista previa). */
function parsePercent(text) {
  const value = String(text).trim()
  if (!/^\d+$/.test(value)) return null
  const n = Number(value)
  return n >= DISCOUNT_MIN && n <= DISCOUNT_MAX ? n : null
}

/**
 * Descuentos (README backend 4.4 y 7.5): un % por producto con fecha de fin opcional.
 * El precio de lista no cambia; la tienda, el carrito y los pedidos usan el precio con descuento.
 */
export default function DiscountsPage() {
  const today = toISODate()
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [selected, setSelected] = useState(() => new Map()) // id → producto
  const [confirm, setConfirm] = useState(null) // { type: 'apply' | 'remove' | 'removeAll', product? }
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [notice, setNotice] = useState(null)

  // Selector de productos: la página vuelve a 1 cuando cambian los filtros
  const [searchText, setSearchText] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const buscar = useDebounce(searchText.trim(), 350)
  const pickerKey = `${buscar}|${categoriaId}`
  const [pickerPageState, setPickerPageState] = useState({ key: pickerKey, page: 1 })
  const pickerPage = pickerPageState.key === pickerKey ? pickerPageState.page : 1

  const [activePage, setActivePage] = useState(1)

  const categories = useFetch(({ signal }) => adminCategoriesService.list({ signal }), [])
  const picker = useFetch(
    ({ signal }) =>
      adminProductsService.list(
        { activo: true, buscar, categoriaId, orden: 'nombre', page: pickerPage, limit: PAGE_SIZE },
        { signal },
      ),
    [buscar, categoriaId, pickerPage],
  )
  const active = useFetch(
    ({ signal }) => adminProductsService.list({ conDescuento: true, orden: 'nombre', page: activePage, limit: PAGE_SIZE }, { signal }),
    [activePage],
  )

  const percent = parsePercent(form.porcentaje)
  const isAll = form.alcance === 'todos'

  const handleField = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  // ───── Selección ─────

  const toggleProduct = (product) =>
    setSelected((prev) => {
      const next = new Map(prev)
      if (next.has(product.id)) next.delete(product.id)
      else next.set(product.id, product)
      return next
    })

  const pickerRows = picker.data?.data ?? []
  const pickerMeta = picker.data?.meta
  const allPageSelected = pickerRows.length > 0 && pickerRows.every((product) => selected.has(product.id))

  const togglePage = () =>
    setSelected((prev) => {
      const next = new Map(prev)
      for (const product of pickerRows) {
        if (allPageSelected) next.delete(product.id)
        else next.set(product.id, product)
      }
      return next
    })

  // ───── Acciones ─────

  const openConfirm = (value) => {
    setActionError(null)
    setConfirm(value)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const formErrors = validateDiscount({ ...form, seleccionados: selected.size }, today)
    setErrors(formErrors)
    if (!hasErrors(formErrors)) openConfirm({ type: 'apply' })
  }

  const finish = (message) => {
    setConfirm(null)
    setNotice(message)
    picker.reload()
    active.reload()
    window.scrollTo({ top: 0 })
  }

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

  const handleApply = () =>
    run(async () => {
      const { actualizados } = await adminDiscountsService.apply({
        porcentaje: percent,
        ...(form.hasta && { hasta: form.hasta }),
        ...(isAll ? { todos: true } : { productoIds: [...selected.keys()] }),
      })
      setForm(INITIAL_FORM)
      setSelected(new Map())
      finish(`Descuento del ${percent} % aplicado a ${plural(actualizados, 'producto', 'productos')}.`)
    })

  const handleRemove = () =>
    run(async () => {
      const removeAll = confirm.type === 'removeAll'
      const { actualizados } = await adminDiscountsService.remove(
        removeAll ? { todos: true } : { productoIds: [confirm.product.id] },
      )
      const activeRows = active.data?.data ?? []
      if (removeAll) setActivePage(1)
      else if (activeRows.length === 1 && activePage > 1) setActivePage(activePage - 1)
      finish(
        removeAll
          ? `Se quitó el descuento de ${plural(actualizados, 'producto', 'productos')}.`
          : `Se quitó el descuento de "${confirm.product.nombre}".`,
      )
    })

  // ───── Textos ─────

  const untilText = form.hasta ? `hasta el ${formatDay(form.hasta)} inclusive` : 'sin fecha de fin'
  const confirmMessage = () => {
    if (!confirm) return null
    if (confirm.type === 'apply') {
      const target = isAll ? 'todos los productos activos' : plural(selected.size, 'producto', 'productos')
      return (
        <>
          <p>
            Se aplica un <strong className="font-medium">{percent} % de descuento</strong> a {target}, {untilText}.
          </p>
          <p className="mt-s12 text-body text-muted">
            Si alguno ya tenía un descuento, se reemplaza. Se ve en la tienda en el momento.
          </p>
        </>
      )
    }
    if (confirm.type === 'removeAll') {
      return `Todos los productos con descuento (${active.data?.meta?.total ?? 0}) vuelven a su precio de lista.`
    }
    return `"${confirm.product.nombre}" vuelve a su precio de lista (${formatCurrency(confirm.product.precio)}).`
  }

  // ───── Tablas ─────

  const productCell = (product) => (
    <div className="flex items-center gap-s12">
      <span className="w-10 shrink-0">
        <ProductImage src={getMainImage(product)} alt="" />
      </span>
      <Link to={`/admin/productos/${product.id}`} className="hover:text-mist">
        {product.nombre}
      </Link>
    </div>
  )

  const pickerColumns = [
    {
      key: 'elegir',
      header: (
        <Checkbox
          checked={allPageSelected}
          onChange={togglePage}
          disabled={pickerRows.length === 0}
          label={<span className="sr-only">Elegir todos los de esta página</span>}
        />
      ),
      className: 'w-10',
      render: (product) => (
        <Checkbox
          checked={selected.has(product.id)}
          onChange={() => toggleProduct(product)}
          label={<span className="sr-only">Elegir {product.nombre}</span>}
        />
      ),
    },
    { key: 'producto', header: 'Producto', render: productCell },
    { key: 'categoria', header: 'Categoría', render: (product) => <span className="text-muted">{product.categoria?.nombre}</span> },
    { key: 'precio', header: 'Precio de lista', align: 'right', render: (product) => formatCurrency(product.precio) },
    {
      key: 'actual',
      header: 'Desc. actual',
      align: 'right',
      render: (product) => (product.descuentoVigente ? `−${product.descuento} %` : emptyCell),
    },
    {
      key: 'nuevo',
      header: percent ? `Con −${percent} %` : 'Con descuento',
      align: 'right',
      render: (product) => (percent ? <strong className="font-medium">{formatCurrency(applyDiscount(product.precio, percent))}</strong> : emptyCell),
    },
    { key: 'stock', header: 'Stock', align: 'right' },
  ]

  const activeRows = active.data?.data ?? []
  const activeMeta = active.data?.meta

  const activeColumns = [
    { key: 'producto', header: 'Producto', render: productCell },
    { key: 'descuento', header: 'Desc.', align: 'right', render: (product) => `−${product.descuento} %` },
    { key: 'precio', header: 'Lista', align: 'right', render: (product) => <span className="text-muted">{formatCurrency(product.precio)}</span> },
    {
      key: 'final',
      header: 'Final',
      align: 'right',
      render: (product) => formatCurrency(applyDiscount(product.precio, product.descuento)),
    },
    {
      key: 'hasta',
      header: 'Hasta',
      render: (product) => <span className="whitespace-nowrap">{product.descuentoHasta ? formatDay(product.descuentoHasta) : 'Sin fecha'}</span>,
    },
    {
      key: 'estado',
      header: 'Estado',
      render: (product) => (
        <span className={product.descuentoVigente && product.activo ? undefined : 'text-muted'}>
          {product.descuentoVigente ? 'Vigente' : 'Vencido'}
          {!product.activo && ' · producto inactivo'}
        </span>
      ),
    },
    {
      key: 'acciones',
      header: '',
      align: 'right',
      render: (product) => (
        <button type="button" className="link text-small" onClick={() => openConfirm({ type: 'remove', product })}>
          Quitar
        </button>
      ),
    },
  ]

  const categoryOptions = (categories.data ?? []).map((category) => ({
    value: String(category.id),
    label: category.activa ? category.nombre : `${category.nombre} (inactiva)`,
  }))

  return (
    <>
      <PageHeader
        title="Descuentos"
        description="Aplicá un porcentaje a los productos que elijas o a toda la tienda. El precio de lista no cambia: al quitar el descuento, el producto vuelve a su precio."
      />

      <Notice onClose={() => setNotice(null)} className="mb-s30">
        {notice}
      </Notice>

      <div className="flex flex-col gap-s60">
        {/* Aplicar */}
        <section aria-labelledby="aplicar-titulo" className="card p-s24 md:p-s30">
          <h2 id="aplicar-titulo" className="text-heading-sm">
            Aplicar descuento
          </h2>
          <form noValidate onSubmit={handleSubmit} className="mt-s24 flex flex-col gap-s24">
            <div className="grid gap-s18 sm:grid-cols-[160px_200px_minmax(0,1fr)]">
              <Input
                label="Porcentaje"
                name="porcentaje"
                inputMode="numeric"
                placeholder="Ej.: 20"
                required
                value={form.porcentaje}
                onChange={handleField}
                error={errors.porcentaje}
                hint={`Entero, de ${DISCOUNT_MIN} a ${DISCOUNT_MAX} %.`}
              />
              <Input
                label="Hasta (opcional)"
                name="hasta"
                type="date"
                min={today}
                value={form.hasta}
                onChange={handleField}
                error={errors.hasta}
                hint="Vale todo ese día."
              />
              <Select label="Aplicar a" name="alcance" options={SCOPE_OPTIONS} value={form.alcance} onChange={handleField} error={errors.alcance} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-s18 border-t border-line-soft pt-s18">
              <p className="text-body text-muted" aria-live="polite">
                {isAll ? (
                  'Se aplica a todos los productos activos. Si alguno ya tenía descuento, se reemplaza.'
                ) : (
                  <>
                    {selected.size === 0 ? 'Todavía no elegiste productos.' : `${plural(selected.size, 'producto elegido', 'productos elegidos')}.`}
                    {selected.size > 0 && (
                      <>
                        {' '}
                        <button type="button" className="link" onClick={() => setSelected(new Map())}>
                          Limpiar selección
                        </button>
                      </>
                    )}
                  </>
                )}
              </p>
              <TextButton type="submit" variant="solid">
                Aplicar descuento
              </TextButton>
            </div>
          </form>
        </section>

        {/* Elegir productos */}
        {!isAll && (
          <section aria-labelledby="elegir-titulo" className="flex flex-col gap-s18">
            <h2 id="elegir-titulo" className="text-heading-sm">
              Elegir productos
            </h2>
            <div className="grid gap-s18 sm:grid-cols-2 lg:max-w-3xl">
              <Input
                type="search"
                label="Buscar"
                placeholder="Nombre del producto"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
              />
              <Select
                label="Categoría"
                placeholder="Todas"
                options={categoryOptions}
                value={categoriaId}
                onChange={(event) => setCategoriaId(event.target.value)}
              />
            </div>
            <p className="text-small text-muted">
              Solo productos activos. La selección se conserva al cambiar de página o de filtro.
            </p>

            {picker.error ? (
              <ErrorMessage error={picker.error} onRetry={picker.reload} />
            ) : (
              <DataTable
                columns={pickerColumns}
                rows={pickerRows}
                loading={picker.loading}
                minWidth={820}
                empty={buscar || categoriaId ? 'Ningún producto activo coincide con la búsqueda.' : 'Todavía no hay productos activos.'}
              />
            )}
            <Pagination
              page={pickerMeta?.page ?? pickerPage}
              totalPages={pickerMeta?.totalPages}
              onChange={(page) => setPickerPageState({ key: pickerKey, page })}
            />
          </section>
        )}

        {/* Descuentos cargados */}
        <section aria-labelledby="activos-titulo" className="flex flex-col gap-s18">
          <div className="flex flex-wrap items-end justify-between gap-s18">
            <div>
              <h2 id="activos-titulo" className="text-heading-sm">
                Descuentos cargados
              </h2>
              {activeMeta && (
                <p className="mt-s6 text-body text-muted">
                  {plural(activeMeta.total, 'producto', 'productos')}. Los vencidos ya no se aplican; podés quitarlos o volver a aplicarles un descuento.
                </p>
              )}
            </div>
            {activeMeta?.total > 0 && (
              <TextButton variant="outline" onClick={() => openConfirm({ type: 'removeAll' })}>
                Quitar todos
              </TextButton>
            )}
          </div>

          {active.error ? (
            <ErrorMessage error={active.error} onRetry={active.reload} />
          ) : (
            <DataTable columns={activeColumns} rows={activeRows} loading={active.loading} minWidth={780} empty="No hay productos con descuento." />
          )}
          <Pagination page={activeMeta?.page ?? activePage} totalPages={activeMeta?.totalPages} onChange={setActivePage} />
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'apply' ? 'Aplicar descuento' : confirm?.type === 'removeAll' ? 'Quitar todos los descuentos' : 'Quitar descuento'}
        message={confirmMessage()}
        confirmLabel={confirm?.type === 'apply' ? 'Aplicar' : 'Quitar'}
        loading={saving}
        error={actionError}
        onConfirm={confirm?.type === 'apply' ? handleApply : handleRemove}
        onClose={() => setConfirm(null)}
      />
    </>
  )
}
