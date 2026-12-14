import ErrorBoundary from './components/ui/ErrorBoundary'
import AppRouter from './routes/AppRouter'

function App() {
  // Red de seguridad general; cada layout tiene además la suya (se reinicia al navegar)
  return (
    <ErrorBoundary>
      <AppRouter />
    </ErrorBoundary>
  )
}

export default App
