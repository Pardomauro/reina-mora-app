import { cn } from '../../utils/cn'
import CloseButton from '../ui/CloseButton'

/** Aviso de éxito/información en una franja Bone. */
export default function Notice({ children, onClose, className }) {
  if (!children) return null
  return (
    <div role="status" className={cn('flex items-start justify-between gap-s12 rounded-[var(--radius-control)] border-l-4 border-ink bg-cream px-s18 py-s12 text-body', className)}>
      <div>{children}</div>
      {onClose && <CloseButton onClick={onClose} className="-my-0.5" />}
    </div>
  )
}
