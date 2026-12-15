import { cn } from '../../utils/cn'

/**
 * Circulito con el color (`hex`). Es decorativo: el nombre del color siempre va en texto al lado.
 * Sin `hex` no dibuja nada.
 */
export default function ColorSwatch({ hex, className }) {
  if (!hex) return null
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-3.5 shrink-0 rounded-full border border-line', className)}
      style={{ backgroundColor: hex }}
    />
  )
}
