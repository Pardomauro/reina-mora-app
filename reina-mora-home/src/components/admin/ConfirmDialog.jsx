import ErrorMessage from '../ui/ErrorMessage'
import Modal from '../ui/Modal'
import TextButton from '../ui/TextButton'

/** Confirmación antes de una acción que cambia datos (desactivar, borrar, cambiar estado). */
export default function ConfirmDialog({
  open,
  title = '¿Confirmás?',
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Volver',
  onConfirm,
  onClose,
  loading = false,
  error,
}) {
  return (
    <Modal open={open} onClose={loading ? undefined : onClose} title={title}>
      {message && <div className="text-body-lg">{message}</div>}
      <ErrorMessage error={error} className="mt-s18" />
      <div className="mt-s24 flex flex-wrap items-center justify-end gap-s12">
        <TextButton variant="outline" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </TextButton>
        <TextButton variant="solid" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </TextButton>
      </div>
    </Modal>
  )
}
