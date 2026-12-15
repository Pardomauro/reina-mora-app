import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import DataTable from '../../components/admin/DataTable'
import ImageManager from '../../components/admin/ImageManager'
import Notice from '../../components/admin/Notice'
import PageHeader from '../../components/admin/PageHeader'
import ProductForm from '../../components/admin/ProductForm'
import StatusText from '../../components/admin/StatusText'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Loader from '../../components/ui/Loader'
import TextButton from '../../components/ui/TextButton'
import TextLink from '../../components/ui/TextLink'
import { useFetch } from '../../hooks/useFetch'
import { adminCategoriesService } from '../../services/adminCategoriesService'
import { adminProductsService } from '../../services/adminProductsService'
import { formatCurrency, formatDate, formatDay } from '../../utils/format'

export default function ProductEditPage() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const location = useLocation()

  const categories = useFetch(({ signal }) => adminCategoriesService.list({ signal }), [])
  const product = useFetch(
    ({ signal }) => (isNew ? Promise.resolve(null) : adminProductsService.get(id, { signal })),
    [id ?? 'nuevo'],
  )

  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)
  const [notice, setNotice] = useState(location.state?.created ? 'Producto creado. Ahora podés cargarle imágenes.' : null)
  const [confirmToggle, setConfirmToggle] = useState(false)
  const [toggling, setToggling] = useState(false)
  const [toggleError, setToggleError] = useState(null)

  const backLink = (
    <TextLink to="/admin/productos" className="text-small text-muted">
      ← Productos
    </TextLink>
  )

  if (product.error) {
    return (
      <>
        <PageHeader title="Producto">{backLink}</PageHeader>
        <ErrorMessage error={product.error} onRetry={product.error.status === 404 ? undefined : product.reload} />
      </>
    )
  }

  const current = product.data
  if (categories.loading || (!isNew && (product.loading || !current))) return <Loader fullPage />

  const handleSubmit = async (payload) => {
    setSaving(true)
    setFormError(null)
    setNotice(null)
    try {
      if (isNew) {
        const created = await adminProductsService.create(payload)
        navigate(`/admin/productos/${created.id}`, { replace: true, state: { created: true } })
        return
      }
      if (Object.keys(payload).length === 0) {
        setNotice('No hay cambios para guardar.')
      } else {
        const updated = await adminProductsService.update(current.id, payload)
        product.setData(updated)
        setNotice('Cambios guardados.')
      }
    } catch (err) {
      setFormError(err)
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async () => {
    setToggling(true)
    setToggleError(null)
    try {
      const updated = current.activo
        ? await adminProductsService.deactivate(current.id)
        : await adminProductsService.update(current.id, { activo: true })
      product.setData((prev) => ({ ...prev, ...updated }))
      setNotice(current.activo ? 'El producto se ocultó de la tienda.' : 'El producto vuelve a estar visible en la tienda.')
      setConfirmToggle(false)
    } catch (err) {
      setToggleError(err)
    } finally {
      setToggling(false)
    }
  }

  return (
    <>
      <PageHeader
        title={isNew ? 'Nuevo producto' : current.nombre}
        actions={
          !isNew && (
            <>
              <StatusText active={current.activo} />
              {current.activo && (
                <TextLink href={`/producto/${current.slug}`} target="_blank" rel="noreferrer" className="text-small">
                  Ver en la tienda
                </TextLink>
              )}
              <TextButton
                className="text-muted"
                onClick={() => {
                  setToggleError(null)
                  setConfirmToggle(true)
                }}
              >
                {current.activo ? 'Desactivar' : 'Reactivar'}
              </TextButton>
            </>
          )
        }
      >
        {backLink}
      </PageHeader>

      <Notice onClose={() => setNotice(null)} className="mb-s30">
        {notice}
      </Notice>

      {categories.error && <ErrorMessage error={categories.error} onRetry={categories.reload} className="mb-s30" />}

      {isNew && categories.data?.filter((category) => category.activa).length === 0 ? (
        <Notice>
          Primero necesitás crear una categoría.{' '}
          <TextLink to="/admin/categorias">Ir a categorías</TextLink>
        </Notice>
      ) : (
        <div className="grid grid-cols-1 gap-s36 md:gap-s60 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section className="min-w-0 max-w-3xl">
            <ProductForm
              // Se reinicia tras guardar, para tomar los ids de los colores recién creados
              key={current ? `${current.id}-${current.updatedAt}` : 'nuevo'}
              product={current}
              categories={categories.data ?? []}
              onSubmit={handleSubmit}
              submitting={saving}
              error={formError}
            />
          </section>

          {!isNew && (
            <div className="flex min-w-0 flex-col gap-s36 md:gap-s60">
              <ImageManager product={current} onChange={(updated) => product.setData((prev) => ({ ...prev, ...updated }))} />
              <DiscountInfo product={current} />
              <PriceHistory productId={current.id} price={current.precio} />
            </div>
          )}
        </div>
      )}

      {isNew && (
        <p className="mt-s30 text-small text-muted">Las imágenes se cargan después de crear el producto.</p>
      )}

      {!isNew && (
        <ConfirmDialog
          open={confirmToggle}
          title={current.activo ? 'Desactivar producto' : 'Reactivar producto'}
          message={
            current.activo
              ? 'Deja de verse en la tienda y no se puede agregar al carrito. Sus ventas e historial se conservan.'
              : 'Vuelve a mostrarse en la tienda (si su categoría está activa).'
          }
          confirmLabel={current.activo ? 'Desactivar' : 'Reactivar'}
          loading={toggling}
          error={toggleError}
          onConfirm={handleToggle}
          onClose={() => setConfirmToggle(false)}
        />
      )}
    </>
  )
}

/** Promo del producto (solo lectura: se carga desde la página Descuentos). */
function DiscountInfo({ product }) {
  return (
    <section className="flex flex-col gap-s12">
      <h2 className="text-heading-sm">Descuento</h2>
      {product.descuento ? (
        <p className="text-body">
          {product.descuentoVigente ? (
            <>
              −{product.descuento} %: se vende a <strong className="font-medium">{formatCurrency(product.precioFinal)}</strong> en lugar de{' '}
              {formatCurrency(product.precio)}
              {product.descuentoHasta ? `, hasta el ${formatDay(product.descuentoHasta)}.` : ', sin fecha de fin.'}
            </>
          ) : (
            <>
              El descuento de {product.descuento} % venció el {formatDay(product.descuentoHasta)}. Se vende a precio de lista.
            </>
          )}
        </p>
      ) : (
        <p className="text-body text-muted">Sin descuento.</p>
      )}
      <TextLink to="/admin/descuentos" className="text-small">
        {product.descuento ? 'Cambiar o quitar en Descuentos' : 'Aplicar uno en Descuentos'}
      </TextLink>
    </section>
  )
}

/** Historial de cambios de precio. Se recarga cuando cambia el precio. */
function PriceHistory({ productId, price }) {
  const { data, loading, error, reload } = useFetch(
    ({ signal }) => adminProductsService.priceHistory(productId, { signal }),
    [productId, price],
  )

  const columns = [
    { key: 'fecha', header: 'Fecha', render: (row) => formatDate(row.fecha, { withTime: true }) },
    { key: 'precioAnterior', header: 'Antes', align: 'right', render: (row) => formatCurrency(row.precioAnterior) },
    { key: 'precioNuevo', header: 'Después', align: 'right', render: (row) => formatCurrency(row.precioNuevo) },
    { key: 'admin', header: 'Por', render: (row) => <span className="text-muted">{row.admin?.nombre ?? '—'}</span> },
  ]

  return (
    <section className="flex flex-col gap-s18">
      <h2 className="text-heading-sm">Historial de precios</h2>
      {error ? (
        <ErrorMessage error={error} onRetry={reload} />
      ) : (
        <DataTable columns={columns} rows={data ?? []} loading={loading} minWidth={420} empty="Sin cambios de precio." />
      )}
    </section>
  )
}
