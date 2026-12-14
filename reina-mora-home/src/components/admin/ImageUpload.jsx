import { useRef, useState } from 'react'
import { IMAGE_ACCEPT, imageFileError } from '../../utils/forms'
import ProductImage from '../store/ProductImage'
import TextButton from '../ui/TextButton'

/**
 * Imagen única (categorías): subir, reemplazar o quitar.
 * `onUpload(file)` y `onRemove()` devuelven promesas.
 */
export default function ImageUpload({ imageUrl, onUpload, onRemove, label = 'Imagen' }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(null) // 'upload' | 'remove' | null
  const [error, setError] = useState(null)

  const run = async (kind, action) => {
    setBusy(kind)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  const handleFile = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const fileError = imageFileError(file)
    if (fileError) {
      setError(fileError)
      return
    }
    run('upload', () => onUpload(file))
  }

  return (
    <div className="flex flex-col gap-s6">
      <span className="text-caption uppercase text-muted">{label}</span>
      <div className="flex items-end gap-s18">
        <div className="w-28 shrink-0">
          <ProductImage src={imageUrl} alt="" aspect="aspect-[4/5]" />
        </div>
        <div className="flex flex-col items-start gap-0.5">
          <input ref={inputRef} type="file" accept={IMAGE_ACCEPT} hidden onChange={handleFile} />
          <TextButton
            onClick={() => inputRef.current?.click()}
            loading={busy === 'upload'}
            loadingText="Subiendo…"
            disabled={Boolean(busy)}
          >
            {imageUrl ? 'Reemplazar' : 'Subir imagen'}
          </TextButton>
          {imageUrl && onRemove && (
            <TextButton
              onClick={() => run('remove', onRemove)}
              loading={busy === 'remove'}
              loadingText="Quitando…"
              disabled={Boolean(busy)}
              className="text-muted"
            >
              Quitar
            </TextButton>
          )}
          <p className="text-caption text-muted">JPG, PNG o WEBP · hasta 5 MB</p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-small">
          — {error}
        </p>
      )}
    </div>
  )
}
