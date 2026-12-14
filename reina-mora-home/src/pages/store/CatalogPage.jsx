import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CategoryNav from '../../components/store/CategoryNav'
import EmptyState from '../../components/store/EmptyState'
import ProductGrid from '../../components/store/ProductGrid'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import Pagination from '../../components/ui/Pagination'
import Select from '../../components/ui/Select'
import TextLink from '../../components/ui/TextLink'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useFetch } from '../../hooks/useFetch'
import { catalogService } from '../../services/catalogService'
import { PAGE_SIZE, PRODUCT_SORT_OPTIONS } from '../../utils/constants'

const DEFAULT_SORT = 'recientes'
const SEARCH_DELAY = 400

/** Arma "?categoria=..&buscar=.." omitiendo vacíos y valores por defecto. */
function buildSearch(current, changes) {
  const next = new URLSearchParams(current)
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === undefined || value === '' || (key === 'orden' && value === DEFAULT_SORT) || (key === 'page' && Number(value) <= 1)) {
      next.delete(key)
    } else {
      next.set(key, String(value))
    }
  }
  return next
}

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const categoria = searchParams.get('categoria') ?? ''
  const buscar = searchParams.get('buscar') ?? ''
  const orden = searchParams.get('orden') ?? DEFAULT_SORT
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  const [searchText, setSearchText] = useState(buscar)
  const searchTimer = useRef(null)
  useEffect(() => () => clearTimeout(searchTimer.current), [])

  const categories = useFetch(({ signal }) => catalogService.getCategories({ signal }), [])
  const products = useFetch(
    ({ signal }) => catalogService.getProducts({ categoria, buscar, orden, page, limit: PAGE_SIZE }, { signal }),
    [categoria, buscar, orden, page],
  )

  const activeCategory = categories.data?.find((category) => category.slug === categoria)
  const title = activeCategory?.nombre ?? 'Todos los productos'
  useDocumentTitle(activeCategory?.nombre ?? 'Tienda')

  const updateParams = (changes, options) => setSearchParams(buildSearch(searchParams, changes), options)

  const handleSearchChange = (event) => {
    const value = event.target.value
    setSearchText(value)
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      updateParams({ buscar: value.trim(), page: null }, { replace: true })
    }, SEARCH_DELAY)
  }

  const handlePageChange = (nextPage) => {
    updateParams({ page: nextPage })
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const items = products.data?.data ?? []
  const meta = products.data?.meta
  const hasFilters = Boolean(categoria || buscar)

  return (
    <section className="pt-s36 md:pt-s60">
      <header className="flex flex-col gap-s30 px-s18 md:px-s30">
        <div className="flex flex-wrap items-end justify-between gap-s12">
          <div className="flex flex-col gap-s12">
            <p className="eyebrow">Tienda</p>
            <h1 className="text-hero">{title}</h1>
          </div>
          {meta && (
            <p className="rounded-full border border-line px-s18 py-s6 text-small tabular-nums text-muted">
              {meta.total} {meta.total === 1 ? 'producto' : 'productos'}
            </p>
          )}
        </div>

        <div className="card flex flex-col gap-s24 p-s18 md:p-s24">
          {categories.data?.length > 0 && (
            <CategoryNav
              categories={categories.data}
              active={categoria || null}
              getHref={(slug) => `/tienda?${buildSearch(searchParams, { categoria: slug, page: null })}`}
            />
          )}

          <div className="grid gap-s18 sm:grid-cols-[minmax(0,1fr)_240px]">
          <Input
            type="search"
            label="Buscar"
            placeholder="Mantel, lino, repasador…"
            value={searchText}
            onChange={handleSearchChange}
          />
          <Select
            label="Ordenar por"
            options={PRODUCT_SORT_OPTIONS}
            value={orden}
            onChange={(event) => updateParams({ orden: event.target.value, page: null })}
          />
          </div>
        </div>
      </header>

      <div className="mt-s36">
        {products.error ? (
          <div className="px-s18 md:px-s30">
            <ErrorMessage error={products.error} onRetry={products.reload} />
          </div>
        ) : !products.loading && items.length === 0 ? (
          <EmptyState
            title="No encontramos productos"
            description={hasFilters ? 'Probá con otra búsqueda o categoría.' : 'Todavía no hay productos publicados.'}
            action={
              hasFilters && (
                <TextLink to="/tienda" variant="outline" onClick={() => setSearchText('')}>
                  Ver todos los productos
                </TextLink>
              )
            }
          />
        ) : (
          <ProductGrid products={items} loading={products.loading} skeletonCount={PAGE_SIZE} />
        )}

        <Pagination className="mt-s60"page={meta?.page ?? page} totalPages={meta?.totalPages} onChange={handlePageChange} />
      </div>
    </section>
  )
}
