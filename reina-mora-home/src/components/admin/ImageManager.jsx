import { useRef, useState } from 'react'
import { adminProductsService } from '../../services/adminProductsService'
import { cn } from '../../utils/cn'
import {
  IMAGE_ACCEPT,
  imageFileError,
  PRODUCT_IMAGES_PER_UPLOAD,
  PRODUCT_MAX_IMAGES,
} from '../../utils/forms'
import { getSortedImages } from '../../utils/product'
import ProductImage from '../store/ProductImage'
import TextButton from '../ui/TextButton'
import ConfirmDialog from './ConfirmDialog'

/**
 * Imágenes de un producto: subir (de a 5, máx. 10), reordenar y borrar.
 * La primera es la principal. Cada acción devuelve el producto actualizado → onChange.
 */
export default function ImageManager({ product, onChange }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [toDelete, setToDelete] = useState(null)

  const images = getSortedImages(product)
  const remaining = PRODUCT_MAX_IMAGES - images.length
  const perUpload = Math.min(PRODUCT_IMAGES_PER_UPLOAD, remaining)

  const run = async (action) => {
    setBusy(true)
    setError(null)
    try {
      const updated = await action()
      onChange(updated)
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  const handleFiles = (event) => {
    const files = [...(event.target.files ?? [])]
    event.target.value = ''
    if (files.length === 0) return
    if (files.length > perUpload) {
      setError(`Podés subir hasta ${perUpload} ${perUpload === 1 ? 'imagen' : 'imágenes'} en esta tanda.`)
      return
    }
    const fileError = files.map(imageFileError).find(Boolean)
    if (fileError) {
      setError(fileError)
      return
    }
    run(() => adminProductsService.addImages(product.id, files))
  }

  const move = (index, direction) => {
    const ids = images.map((image) => image.id)
    const target = index + direction
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    run(() => adminProductsService.reorderImages(product.id, ids))
  }

  const confirmDelete = async () => {
    const ok = await run(() => adminProductsService.deleteImage(product.id, toDelete.id))
    if (ok) setToDelete(null)
  }

  return (
    <section className="flex flex-col gap-s18">
      <div className="flex flex-wrap items-baseline justify-between gap-s12">
        <h2 className="text-heading-sm">Imágenes</h2>
        <span className="text-small text-muted">
          {images.length} de {PRODUCT_MAX_IMAGES} · la primera es la principal
        </span>
      </div>

      {images.length > 0 ? (
        <ul
          className={cn(
            'grid grid-cols-2 gap-s12 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-3',
            busy && 'opacity-60',
          )}
        >
          {images.map((image, index) => (
            <li key={image.id} className="flex min-w-0 flex-col gap-s6">
              <ProductImage src={image.url} alt={`Imagen ${index + 1}`} />
              <div className="flex flex-wrap items-center justify-between gap-x-s6 gap-y-1 text-small">
                <span className="text-caption uppercase text-muted">{index === 0 ? 'Principal' : index + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-paper disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                    onClick={() => move(index, -1)}
                    disabled={busy || index === 0}
                    aria-label="Mover a la izquierda"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-paper disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                    onClick={() => move(index, 1)}
                    disabled={busy || index === images.length - 1}
                    aria-label="Mover a la derecha"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    className="link ml-1 disabled:opacity-30"
                    onClick={() => setToDelete(image)}
                    disabled={busy}
                  >
                    Borrar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-[var(--radius-control)] bg-bone px-s18 py-s24 text-body text-muted">
          Este producto todavía no tiene imágenes. Sin imagen se muestra un recuadro gris en la tienda.
        </p>
      )}

      <div className="flex flex-col items-start gap-0.5">
        <input ref={inputRef} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={handleFiles} />
        <TextButton
          onClick={() => inputRef.current?.click()}
          loading={busy}
          loadingText="Procesando…"
          disabled={remaining <= 0}
        >
          Agregar imágenes
        </TextButton>
        <p className="text-caption text-muted">
          {remaining > 0
            ? `JPG, PNG o WEBP · hasta 5 MB cada una · hasta ${perUpload} por vez`
            : 'Llegaste al máximo de 10 imágenes.'}
        </p>
      </div>

      {error && (
        <p role="alert" className="text-small">
          — {error}
        </p>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Borrar imagen"
        message="La imagen se elimina definitivamente."
        confirmLabel="Borrar"
        loading={busy}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </section>
  )
}
