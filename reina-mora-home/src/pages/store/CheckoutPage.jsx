import { useEffect, useState } from 'react'
import CheckoutForm from '../../components/store/CheckoutForm'
import ColorSwatch from '../../components/store/ColorSwatch'
import EmptyState from '../../components/store/EmptyState'
import Price from '../../components/store/Price'
import ProductImage from '../../components/store/ProductImage'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Loader from '../../components/ui/Loader'
import TextButton from '../../components/ui/TextButton'
import TextLink from '../../components/ui/TextLink'
import { useCart } from '../../hooks/useCart'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useFetch } from '../../hooks/useFetch'
import { orderService } from '../../services/orderService'
import { formatCurrency } from '../../utils/format'
import { cartItemKey } from '../../utils/product'

/**
 * Encargar pedido (README 4.2): POST /pedidos → redirige a `whatsappUrl`.
 */
export default function CheckoutPage() {
  useDocumentTitle('Tu pedido')
  const { token, items, total, loading, hasStockIssues, refresh, markOrdered, open } = useCart()
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)
  const [order, setOrder] = useState(null)
  const [metodoEnvio, setMetodoEnvio] = useState('')

  const shipping = useFetch(({ signal }) => orderService.getShippingOptions({ signal }), [])
  const selectedShipping = shipping.data?.find((option) => option.metodo === metodoEnvio)
  const shippingCost = selectedShipping?.costo ?? 0

  // Precios y stock actualizados al entrar
  useEffect(() => {
    refresh().catch(() => {})
  }, [refresh])

  const handleSubmit = async (customer) => {
    setSubmitting(true)
    setServerError(null)
    try {
      const created = await orderService.create({ cartToken: token, ...customer })
      setOrder(created)
      markOrdered()
      window.location.href = created.whatsappUrl
    } catch (error) {
      setServerError(error)
      // Sin stock, producto desactivado o carrito vencido: traer el estado real
      if (error.status === 400 || error.status === 404) refresh().catch(() => {})
    } finally {
      setSubmitting(false)
    }
  }

  if (order) return <OrderConfirmation order={order} />

  if (loading) return <Loader fullPage />

  if (items.length === 0) {
    return (
      <EmptyState
        title="Tu carrito está vacío"
        description="Agregá productos para poder encargar tu pedido."
        action={
          <TextLink to="/tienda" variant="solid">
            Ir a la tienda
          </TextLink>
        }
      />
    )
  }

  return (
    <section className="px-s18 pt-s36 md:px-s30 md:pt-s60">
      <p className="eyebrow">Finalizar compra</p>
      <h1 className="mt-s12 text-hero">Tu pedido</h1>
      <p className="mt-s18 max-w-lg font-serif text-body-lg text-muted">
        Completá tus datos. Al enviar, se abre WhatsApp con el detalle del pedido para coordinar el pago y la entrega.
      </p>

      <div className="mt-s36 grid gap-s24 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-s36">
        <div className="card p-s24 md:p-s36">
          <h2 className="mb-s24 text-heading-sm">Datos de contacto y entrega</h2>
          {shipping.error ? (
            <ErrorMessage error={shipping.error} onRetry={shipping.reload} />
          ) : shipping.loading ? (
            <Loader label="Cargando formas de entrega…" />
          ) : (
            <CheckoutForm
              onSubmit={handleSubmit}
              submitting={submitting}
              disabled={hasStockIssues}
              serverError={serverError}
              shippingOptions={shipping.data ?? []}
              metodoEnvio={metodoEnvio}
              onMetodoEnvioChange={setMetodoEnvio}
            />
          )}
        </div>

        <aside className="card h-fit p-s24 md:p-s30 lg:sticky lg:top-28">
          <div className="flex items-baseline justify-between">
            <h2 className="text-heading-sm">Resumen</h2>
            <TextButton uppercase={false} onClick={open} className="text-small">
              Editar
            </TextButton>
          </div>

          <ul className="mt-s18 flex flex-col divide-y divide-line-soft">
            {items.map((item) => (
              <li key={cartItemKey(item)} className="flex gap-s12 py-s12 text-body">
                <div className="w-14 shrink-0">
                  <ProductImage src={item.imagen} alt="" />
                </div>
                <div className="flex flex-1 justify-between gap-s12">
                  <div>
                    <p>{item.nombre}</p>
                    {item.color && (
                      <p className="flex items-center gap-s6 text-small">
                        <ColorSwatch hex={item.color.hex} />
                        Color: {item.color.nombre}
                      </p>
                    )}
                    <p className="text-small text-muted">
                      {item.cantidad} ×{' '}
                      <Price price={item.precio} listPrice={item.precioLista} discount={item.descuento} />
                    </p>
                    {!item.stockSuficiente && <p className="text-small">— Stock insuficiente</p>}
                  </div>
                  <span className="shrink-0 tabular-nums">{formatCurrency(item.subtotal)}</span>
                </div>
              </li>
            ))}
          </ul>

          <dl className="mt-s12 flex flex-col gap-s6 border-t border-line-soft pt-s12 text-body">
            <div className="flex items-baseline justify-between gap-s12">
              <dt className="text-muted">Productos</dt>
              <dd className="tabular-nums">{formatCurrency(total)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-s12">
              <dt className="text-muted">Envío</dt>
              <dd className="text-right tabular-nums">
                {!selectedShipping ? (
                  <span className="text-small text-muted">Elegí una forma de entrega</span>
                ) : shippingCost > 0 ? (
                  formatCurrency(shippingCost)
                ) : (
                  'Sin costo'
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-s12 flex items-baseline justify-between border-t border-ink pt-s18">
            <span className="eyebrow">Total</span>
            <span className="font-serif text-heading tabular-nums">{formatCurrency(total + shippingCost)}</span>
          </div>

          {hasStockIssues && (
            <p className="mt-s12 text-small">— Hay productos sin stock suficiente. Editá el carrito para continuar.</p>
          )}
        </aside>
      </div>
    </section>
  )
}

function OrderConfirmation({ order }) {
  return (
    <EmptyState
      title={`Pedido ${order.codigo} registrado`}
      description="Te estamos llevando a WhatsApp con el detalle del pedido. Si no se abre solo, usá el enlace."
      action={
        <div className="flex flex-col items-center gap-s18">
          <TextLink href={order.whatsappUrl} variant="solid">
            Abrir WhatsApp
          </TextLink>
          <TextLink to="/tienda" className="text-small text-muted">
            Volver a la tienda
          </TextLink>
        </div>
      }
    />
  )
}
