import { useDocumentTitle } from '../../hooks/useDocumentTitle'

/** Temporal: marca las páginas que se construyen en los próximos pasos. */
export default function PagePlaceholder({ title, description }) {
  useDocumentTitle(title)

  return (
    <section className="px-s18 py-s90 md:px-s30">
      <h1 className="text-display">{title}</h1>
      {description && <p className="mt-s12 max-w-md text-body text-muted">{description}</p>}
    </section>
  )
}
