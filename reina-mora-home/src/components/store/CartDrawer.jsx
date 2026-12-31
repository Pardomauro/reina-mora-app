import { useCart } from '../../hooks/useCart'
import { formatCurrency } from '../../utils/format'
import { cartItemKey } from '../../utils/product'
import Loader from '../ui/Loader'
import Modal from '../ui/Modal'
import TextButton from '../ui/TextButton'
import TextLink from '../ui/TextLink'
import CartItem from './CartItem'
import EmptyState from './EmptyState'

/** Panel lateral del carrito. Se abre desde el header o al agregar un producto. */
export default function CartDrawer() {
  const { isOpen, close, items, itemCount, total, notices, dismissNotices, hasStockIssues, loading } = useCart()

  const footer = items.length > 0 && (
    <div className="flex flex-col gap-s12">
      <div className="flex items-baseline justify-between">
        <span className="eyebrow">Total</span>
        <span className="font-serif text-heading-sm tabular-nums">{formatCurrency(total)}</span>
      </div>
      <p className="text-caption text-muted">El envío se elige en el siguiente paso. El pago y la entrega se coordinan por WhatsApp.</p>
      {hasStockIssues && <p className="text-small">— Revisá los productos marcados antes de encargar.</p>}
      <div className="mt-s6 flex flex-col gap-s12">
        {hasStockIssues ? (
          <span className="btn btn-solid w-full" aria-disabled="true">
            Encargar pedido
          </span>
        ) : (
          <TextLink to="/pedido" variant="solid" className="w-full" onClick={close}>
            Encargar pedido
          </TextLink>
        )}
        <TextButton variant="outline" onClick={close} className="w-full">
          Seguir comprando
        </TextButton>
      </div>
    </div>
  )

  return (
    <Modal open={isOpen} onClose={close} title={`Carrito (${itemCount})`} variant="right" footer={footer}>
      {notices.length > 0 && (
        <div role="status" className="mb-s12 rounded-[var(--radius-control)] bg-paper p-s18 text-small">
          <ul className="flex flex-col gap-0.5">
            {notices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
          <button type="button" className="link mt-s6" onClick={dismissNotices}>
            Entendido
          </button>
        </div>
      )}

      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <EmptyState
          className="py-s60"
          title="Tu carrito está vacío"
          description="Recorré la tienda y agregá lo que más te guste."
          action={
            <TextLink to="/tienda" variant="solid" onClick={close}>
              Ir a la tienda
            </TextLink>
          }
        />
      ) : (
        <ul className="divide-y divide-line-soft">
          {items.map((item) => (
            <CartItem key={cartItemKey(item)} item={item} onNavigate={close} />
          ))}
        </ul>
      )}
    </Modal>
  )
}
