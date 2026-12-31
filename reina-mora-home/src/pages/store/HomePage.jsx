import logo from '../../assets/logo-reina-mora.webp'
import CategoryCard from '../../components/store/CategoryCard'
import EmptyState from '../../components/store/EmptyState'
import ProductCard from '../../components/store/ProductCard'
import { ProductCardSkeleton } from '../../components/store/ProductGrid'
import Carousel from '../../components/ui/Carousel'
import ErrorMessage from '../../components/ui/ErrorMessage'
import TextLink from '../../components/ui/TextLink'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useFetch } from '../../hooks/useFetch'
import { catalogService } from '../../services/catalogService'
import { SITE } from '../../utils/constants'

// Ancho de cada tarjeta del carrusel: en celular se asoma la siguiente para invitar a deslizar
const CATEGORY_ITEM = 'w-[62%] sm:w-[40%] md:w-[calc((100%-48px)/3)] lg:w-[calc((100%-72px)/4)]'
const PRODUCT_ITEM = 'w-[66%] sm:w-[42%] md:w-[calc((100%-48px)/3)] lg:w-[calc((100%-72px)/4)]'

const HOW_TO_BUY = [
  { title: 'Elegí', text: 'Recorré la tienda y agregá al carrito los productos que quieras.' },
  { title: 'Encargá', text: 'Completá tus datos de contacto y entrega. No hace falta crear una cuenta.' },
  { title: 'Coordinamos', text: 'Te llevamos a WhatsApp con el detalle del pedido para acordar el pago y la entrega.' },
]

/** Destacados; si no hay ninguno marcado, muestra los más recientes. */
async function fetchShowcase({ signal }) {
  const featured = await catalogService.getProducts({ destacado: true, limit: 6 }, { signal })
  if (featured.data.length > 0) return { title: 'Destacados', products: featured.data }
  const recent = await catalogService.getProducts({ limit: 6 }, { signal })
  return { title: 'Novedades', products: recent.data }
}

export default function HomePage() {
  useDocumentTitle(null)

  const categories = useFetch(({ signal }) => catalogService.getCategories({ signal }), [])
  const showcase = useFetch(fetchShowcase, [])

  const hasCategories = categories.data?.length > 0
  const hasProducts = showcase.data?.products.length > 0
  const storeIsEmpty = !categories.loading && !showcase.loading && !hasCategories && !hasProducts

  return (
    <>
      {/* Portada editorial: tarjeta destacada sobre el lienzo */}
      <section className="px-s18 pt-s24 md:px-s30 md:pt-s36">
        <div className="card grid gap-s24 overflow-hidden p-s12 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-0 md:rounded-[32px]">
          <div className="flex flex-col justify-center gap-s24 px-s12 py-s36 md:px-s60 md:py-s90">
            <p className="eyebrow">{SITE.tagline}</p>
            <h1 className="max-w-xl text-hero">Textiles para vestir tu casa</h1>
            <p className="max-w-md font-serif text-body-lg text-muted md:text-[19px]">
              Manteles, repasadores, caminos de mesa, sujetadores y más piezas para la mesa y el hogar.
            </p>
            <div className="mt-s6 flex flex-wrap items-center gap-s12">
              <TextLink to="/tienda" variant="solid">
                Ver la tienda
              </TextLink>
              <a href="#como-comprar" className="btn btn-outline">
                Cómo comprar
              </a>
            </div>
          </div>
          {/* Imagen de marca fija (no depende de los productos) */}
          <div className="flex aspect-[4/3] items-center justify-center rounded-[var(--radius-inner)] border border-line bg-cream px-s24 md:aspect-auto md:min-h-[62vh] md:rounded-[24px]">
            <img src={logo} alt="" className="w-4/5 max-w-md mix-blend-multiply" />
          </div>
        </div>
      </section>

      {/* Categorías */}
      {hasCategories && (
        <section className="mt-s90 md:mt-s120">
          <header className="mb-s30 flex items-end justify-between gap-s12 px-s18 md:px-s30">
            <div className="flex flex-col gap-s6">
              <p className="eyebrow">Explorá</p>
              <h2 className="text-heading">Categorías</h2>
            </div>
            <TextLink to="/tienda" className="text-body">
              Ver todo
            </TextLink>
          </header>
          <Carousel label="Categorías" itemClassName={CATEGORY_ITEM}>
            {categories.data.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </Carousel>
        </section>
      )}

      {/* Destacados / novedades */}
      <section className="mt-s90 md:mt-s120">
        {showcase.error ? (
          <div className="px-s18 md:px-s30">
            <ErrorMessage error={showcase.error} onRetry={showcase.reload} />
          </div>
        ) : storeIsEmpty ? (
          <EmptyState
            title="Estamos preparando la tienda"
            description="Muy pronto vas a encontrar nuestros productos acá."
          />
        ) : (
          (showcase.loading || hasProducts) && (
            <>
              <header className="mb-s30 flex items-end justify-between gap-s12 px-s18 md:px-s30">
                <div className="flex flex-col gap-s6">
                  <p className="eyebrow">Selección</p>
                  <h2 className="text-heading">{showcase.data?.title ?? 'Destacados'}</h2>
                </div>
                <TextLink to="/tienda" className="text-body">
                  Ver todo
                </TextLink>
              </header>
              <Carousel label={showcase.data?.title ?? 'Destacados'} itemClassName={PRODUCT_ITEM}>
                {showcase.loading && !hasProducts
                  ? Array.from({ length: 4 }, (_, index) => <ProductCardSkeleton key={index} />)
                  : showcase.data.products.map((product) => <ProductCard key={product.id} product={product} />)}
              </Carousel>
            </>
          )
        )}
      </section>

      {/* Cómo comprar */}
      <section id="como-comprar" className="mt-s90 scroll-mt-28 px-s18 md:mt-s120 md:px-s30">
        <div className="rounded-[32px] border border-line px-s24 py-s60 md:px-s60 md:py-s90">
          <div className="grid gap-s24 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-s60">
            <div className="flex flex-col gap-s12">
              <p className="eyebrow">En tres pasos</p>
              <h2 className="text-heading">Cómo comprar</h2>
              <p className="max-w-sm font-serif text-body-lg text-muted">
                Sin registrarte y sin pagar online: encargás desde la web y coordinamos todo por WhatsApp.
              </p>
            </div>
            <ol className="grid gap-s12 sm:grid-cols-3">
              {HOW_TO_BUY.map((step, index) => (
                <li key={step.title} className="card flex flex-col gap-s12 p-s24">
                  <span className="flex size-10 items-center justify-center rounded-full bg-ink font-serif text-body-lg text-cream">
                    {index + 1}
                  </span>
                  <span className="mt-s6 font-serif text-heading-sm">{step.title}</span>
                  <p className="text-body text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  )
}
