import { Component } from 'react'
import TextButton from './TextButton'

/** Error al cargar un chunk lazy (típico tras publicar una versión nueva del sitio). */
function isChunkError(error) {
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(
    `${error?.name} ${error?.message}`,
  )
}

/**
 * Atrapa errores de render para no dejar la pantalla en blanco.
 * Usar con `key={pathname}` para que se reinicie al navegar.
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Error de render:', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const outdated = isChunkError(error)

    return (
      <div role="alert" className="flex min-h-[50vh] flex-col items-center justify-center gap-s18 px-s18 py-s90 text-center">
        <p className="eyebrow">{outdated ? 'Nueva versión disponible' : 'Error'}</p>
        <h1 className="text-display">{outdated ? 'El sitio se actualizó' : 'Algo salió mal'}</h1>
        <p className="max-w-sm text-body text-muted">
          {outdated
            ? 'Recargá la página para ver la versión más reciente.'
            : 'Ocurrió un error inesperado al mostrar esta página. Probá recargarla.'}
        </p>
        <TextButton variant="solid" className="mt-s12" onClick={() => window.location.reload()}>Recargar página</TextButton>
      </div>
    )
  }
}
