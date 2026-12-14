import { useState } from 'react'
import { adminOrdersService } from '../../services/adminOrdersService'
import { getOrderActions } from '../../utils/constants'
import { cn } from '../../utils/cn'
import { formatCurrency } from '../../utils/format'
import TextButton from '../ui/TextButton'
import ConfirmDialog from './ConfirmDialog'

/**
 * Botones para cambiar el estado de un pedido (README 4.3), cada uno con confirmación.
 * `onChanged(pedidoActualizado)` se llama al terminar bien.
 * Un 409 (sin stock al confirmar) se muestra en el diálogo y el pedido sigue igual.
 */
export default function OrderStatusActions({ order, onChanged, compact = false, className }) {
  const [action, setAction] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const actions = getOrderActions(order.estado)
  if (actions.length === 0) return compact ? <span className="text-small text-muted">—</span> : null

  const open = (selected) => {
    setError(null)
    setAction(selected)
  }

  const confirm = async () => {
    setSaving(true)
    setError(null)
    try {
      const updated = await adminOrdersService.changeStatus(order.id, action.to)
      setAction(null)
      onChanged?.(updated)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className={cn('flex flex-wrap items-center', compact ? 'justify-end gap-x-s18 gap-y-0.5' : 'gap-s24', className)}>
        {actions.map((item) =>
          compact ? (
            <button
              key={item.to}
              type="button"
              className={cn('link whitespace-nowrap text-small', !item.primary && 'text-muted')}
              onClick={() => open(item)}
            >
              {item.label}
            </button>
          ) : (
            <TextButton key={item.to} onClick={() => open(item)} className={cn(!item.primary && 'text-muted')}>
              {item.label}
            </TextButton>
          ),
        )}
      </div>

      <ConfirmDialog
        open={Boolean(action)}
        title={action?.title}
        message={
          action && (
            <>
              <p className="font-mono text-body text-muted">
                {order.codigo} · {order.clienteNombre} · {formatCurrency(order.total)}
              </p>
              <p className="mt-s12">{action.message}</p>
            </>
          )
        }
        confirmLabel={action?.confirmLabel}
        loading={saving}
        error={error}
        onConfirm={confirm}
        onClose={() => setAction(null)}
      />
    </>
  )
}
