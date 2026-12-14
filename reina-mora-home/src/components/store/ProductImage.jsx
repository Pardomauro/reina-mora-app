import { cn } from '../../utils/cn'

/**
 * Imagen de producto recortada (3:4 por defecto) con esquinas redondeadas.
 * Sin URL muestra un bloque beige con la leyenda "Sin imagen".
 */
export default function ProductImage({ src, alt, aspect = 'aspect-[3/4]', loading = 'lazy', className }) {
  return (
    <div className={cn('relative w-full overflow-hidden rounded-[var(--radius-inner)] bg-bone', aspect, className)}>
      {src ? (
        <img src={src} alt={alt} loading={loading} decoding="async" className="absolute inset-0 size-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-caption uppercase tracking-label text-muted">
          Sin imagen
        </span>
      )}
    </div>
  )
}
