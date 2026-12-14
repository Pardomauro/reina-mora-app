import { ORDER_STATUS } from '../../utils/constants'
import { cn } from '../../utils/cn'

// Marcas tipográficas en lugar de colores: ○ pendiente · ● venta · — cancelado
const MARK = { PENDIENTE: '○', CONFIRMADO: '●', ENTREGADO: '●', CANCELADO: '—' }

export default function OrderStatusText({ estado, className }) {
  return (
    <span className={cn('inline-flex items-center gap-s6 whitespace-nowrap text-small', estado === 'CANCELADO' && 'text-muted', className)}>
      <span aria-hidden="true">{MARK[estado]}</span>
      {ORDER_STATUS[estado]?.label ?? estado}
    </span>
  )
}
