import TextLink from '../../components/ui/TextLink'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Página no encontrada')

  return (
    <section className="px-s18 pt-s36 md:px-s30 md:pt-s60">
      <div className="card flex min-h-[50vh] flex-col items-center justify-center gap-s18 px-s18 py-s90 text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="text-hero">Esta página no existe</h1>
        <p className="max-w-sm font-serif text-body-lg text-muted">Puede que el enlace esté mal escrito o que la página se haya movido.</p>
        <TextLink to="/tienda" variant="solid" className="mt-s12">
          Volver a la tienda
        </TextLink>
      </div>
    </section>
  )
}
