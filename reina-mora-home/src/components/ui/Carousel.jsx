import { Children, useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../../utils/cn'

/**
 * Fila horizontal desplazable.
 * - En celular se arrastra con el dedo (scroll nativo con snap: cada tarjeta encastra).
 * - Las flechas avanzan o retroceden casi un ancho de pantalla y se desactivan en los extremos.
 * - Si todo entra, las flechas no se muestran.
 * `itemClassName` define el ancho de cada tarjeta por breakpoint.
 */
export default function Carousel({ label, itemClassName, className, children }) {
  const trackRef = useRef(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const count = Children.count(children)

  const update = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    // Tolerancia de 2px por redondeos de subpíxel
    setCanPrev(track.scrollLeft > 2)
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 2)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    update()
    track.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(track)
    return () => {
      track.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [update, count])

  const scroll = (direction) => {
    const track = trackRef.current
    if (!track) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const hasOverflow = canPrev || canNext

  return (
    <div role="region" aria-roledescription="carrusel" aria-label={label} className={cn('relative', className)}>
      <ul
        ref={trackRef}
        // Enfocable para desplazar con las flechas del teclado
        tabIndex={0}
        className={cn(
          'no-scrollbar flex snap-x snap-mandatory gap-s12 overflow-x-auto overscroll-x-contain px-s18 pb-s6 md:gap-s24 md:px-s30',
          'scroll-px-s18 md:scroll-px-s30',
          'focus-visible:outline-offset-[-2px]',
        )}
      >
        {Children.map(children, (child) =>
          child ? <li className={cn('flex shrink-0 snap-start *:w-full', itemClassName)}>{child}</li> : null,
        )}
      </ul>

      {hasOverflow && (
        <>
          <ArrowButton direction="prev" disabled={!canPrev} onClick={() => scroll(-1)} />
          <ArrowButton direction="next" disabled={!canNext} onClick={() => scroll(1)} />
        </>
      )}
    </div>
  )
}

function ArrowButton({ direction, disabled, onClick }) {
  const isPrev = direction === 'prev'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isPrev ? 'Ver anteriores' : 'Ver siguientes'}
      className={cn(
        'absolute top-[38%] z-10 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-ink bg-cream text-ink transition-[opacity,background-color,color] md:size-12',
        'hover:bg-ink hover:text-cream',
        'disabled:pointer-events-none disabled:opacity-0',
        isPrev ? 'left-s6 md:left-s12' : 'right-s6 md:right-s12',
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path
          d={isPrev ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
