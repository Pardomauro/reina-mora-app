import { useDocumentTitle } from '../../hooks/useDocumentTitle'

/**
 * Título de página del panel + acciones a la derecha. También fija el título de la pestaña
 * (`documentTitle` si `title` no es texto).
 */
export default function PageHeader({ title, documentTitle, description, actions, children }) {
  const tabTitle = documentTitle ?? (typeof title === 'string' ? title : null)
  useDocumentTitle(tabTitle ? `${tabTitle} · Admin` : 'Admin')

  return (
    <header className="mb-s36 flex flex-col gap-s12">
      {children}
      <div className="flex flex-wrap items-end justify-between gap-s18">
        <div>
          <h1 className="text-display">{title}</h1>
          {description && <p className="mt-s6 max-w-xl text-body text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-s24">{actions}</div>}
      </div>
    </header>
  )
}
