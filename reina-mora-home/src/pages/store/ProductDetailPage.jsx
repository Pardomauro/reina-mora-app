import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AddToCartButton from '../../components/store/AddToCartButton'
import ColorPicker from '../../components/store/ColorPicker'
import EmptyState from '../../components/store/EmptyState'
import ImageGallery from '../../components/store/ImageGallery'
import Price from '../../components/store/Price'
import ProductGrid from '../../components/store/ProductGrid'
import QuantitySelector from '../../components/store/QuantitySelector'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Loader from '../../components/ui/Loader'
import TextLink from '../../components/ui/TextLink'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useFetch } from '../../hooks/useFetch'
import { catalogService } from '../../services/catalogService'
import { CART_MAX_QTY } from '../../utils/constants'
import { formatDay } from '../../utils/format'
import { getSortedImages, getStockLabel, hasColors } from '../../utils/product'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const { data: product, loading, error, reload } = useFetch(
    ({ signal }) => catalogService.getProduct(slug, { signal }),
    [slug],
  )

  useDocumentTitle(product?.nombre ?? 'Producto')

  if (error?.status === 404) {
    return (
      <EmptyState
        title="Este producto no está disponible"
        description="Puede que ya no esté a la venta o que el enlace sea incorrecto."
        action={
          <TextLink to="/tienda" variant="solid">
            Volver a la tienda
          </TextLink>
        }
      />
    )
  }

  if (error) {
    return (
      <div className="px-s18 py-s60 md:px-s30">
        <ErrorMessage error={error} onRetry={reload} />
      </div>
    )
  }

  // Mientras cambia de producto no mostramos el anterior
  if (loading && product?.slug !== slug) return <Loader fullPage />
  if (!product) return <Loader fullPage />

  // `key` reinicia cantidad y galería al pasar a otro producto
  return <ProductDetail key={product.id} product={product} />
}

function ProductDetail({ product }) {
  const [quantity, setQuantity] = useState(1)
  const [colorId, setColorId] = useState(null)
  const images = getSortedImages(product)
  const byColor = hasColors(product)
  const color = byColor ? product.colores.find((item) => item.id === colorId) : null
  // Con colores, el límite es el stock del color elegido; antes de elegir, el total.
  const stock = color ? color.stock : product.stock
  const maxQuantity = Math.max(1, Math.min(stock, CART_MAX_QTY))
  const soldOut = product.stock <= 0

  const chooseColor = (id) => {
    setColorId(id)
    setQuantity(1) // el nuevo color puede tener menos stock
  }

  return (
    <>
      <article className="grid gap-s24 px-s18 pt-s24 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-s36 md:px-s30 md:pt-s36">
        <ImageGallery images={images} alt={product.nombre} />

        <div>
          <div className="flex flex-col gap-s24 md:sticky md:top-28 md:py-s24">
            <nav aria-label="Ubicación" className="eyebrow flex flex-wrap items-center gap-s6">
              <Link to="/tienda" className="transition-colors hover:text-ink">
                Tienda
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                to={`/tienda?categoria=${encodeURIComponent(product.categoria.slug)}`}
                className="transition-colors hover:text-ink"
              >
                {product.categoria.nombre}
              </Link>
            </nav>

            <h1 className="text-display md:text-[clamp(36px,4vw,54px)]">{product.nombre}</h1>

            <div className="flex flex-wrap items-center gap-s18">
              <p>
                <Price
                  price={product.precio}
                  listPrice={product.precioLista}
                  discount={product.descuento}
                  className="font-serif text-heading"
                  listClassName="text-body-lg"
                />
              </p>
              <p className="rounded-full border border-line px-s12 py-1 text-small text-muted">
                {getStockLabel(stock)}
              </p>
            </div>
            {product.descuento && product.descuentoHasta && (
              <p className="-mt-s12 text-small text-muted">Precio promocional hasta el {formatDay(product.descuentoHasta)}.</p>
            )}

            <div className="card flex flex-col gap-s18 p-s24">
              {byColor && !soldOut && (
                <ColorPicker colors={product.colores} value={colorId} onChange={chooseColor} />
              )}

              {!soldOut && (
                <div className="flex items-center justify-between gap-s12">
                  <span className="eyebrow">Cantidad</span>
                  <QuantitySelector
                    value={quantity}
                    max={maxQuantity}
                    onChange={setQuantity}
                    disabled={byColor && !color}
                    className="w-fit"
                  />
                </div>
              )}

              <AddToCartButton product={product} quantity={quantity} color={color} />

              <p className="text-small text-muted">Encargás online y coordinamos el pago y la entrega por WhatsApp.</p>
            </div>

            {product.descripcion && (
              <div className="border-t border-line pt-s24">
                <h2 className="eyebrow font-sans">Descripción</h2>
                <p className="mt-s12 max-w-prose font-serif text-body-lg whitespace-pre-line">{product.descripcion}</p>
              </div>
            )}
          </div>
        </div>
      </article>

      <RelatedProducts product={product} />
    </>
  )
}

/** Otros productos de la misma categoría. */
function RelatedProducts({ product }) {
  const { data } = useFetch(
    ({ signal }) => catalogService.getProducts({ categoria: product.categoria.slug, limit: 4 }, { signal }),
    [product.categoria.slug],
  )
  const related = (data?.data ?? []).filter((item) => item.id !== product.id).slice(0, 3)

  if (related.length === 0) return null

  return (
    <section className="mt-s90 md:mt-s120">
      <header className="mb-s30 flex items-end justify-between gap-s12 px-s18 md:px-s30">
        <div className="flex flex-col gap-s6">
          <p className="eyebrow">Relacionados</p>
          <h2 className="text-heading">También te puede gustar</h2>
        </div>
        <TextLink to={`/tienda?categoria=${encodeURIComponent(product.categoria.slug)}`} className="text-body">
          Ver {product.categoria.nombre.toLowerCase()}
        </TextLink>
      </header>
      <ProductGrid products={related} />
    </section>
  )
}
