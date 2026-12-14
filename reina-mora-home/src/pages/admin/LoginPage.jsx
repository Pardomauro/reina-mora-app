import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../../components/layout/Logo'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Input from '../../components/ui/Input'
import Loader from '../../components/ui/Loader'
import TextButton from '../../components/ui/TextButton'
import { useAuth } from '../../hooks/useAuth'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { hasErrors } from '../../utils/forms'
import { validateLogin } from '../../utils/validation'

export default function LoginPage() {
  useDocumentTitle('Ingresar · Admin')
  const { login, isAuthenticated, loading, sessionExpired } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const from = location.state?.from?.pathname ?? '/admin'

  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <Loader fullPage label="Verificando sesión…" />
  if (isAuthenticated && !submitting) return <Navigate to={from} replace />

  const handleChange = (event) => setValues((prev) => ({ ...prev, [event.target.name]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validation = validateLogin(values)
    setErrors(validation)
    if (hasErrors(validation)) return

    setSubmitting(true)
    setServerError(null)
    try {
      await login(values.email.trim().toLowerCase(), values.password)
      navigate(from, { replace: true })
    } catch (error) {
      setServerError(error)
      setSubmitting(false)
    }
  }

  return (
    <main id="contenido" className="flex min-h-screen flex-col items-center justify-center px-s18 py-s60">
      <div className="card w-full max-w-md p-s24 md:p-s36">
        <div className="flex flex-col items-center gap-s12 text-center">
          <Logo className="h-20 mix-blend-multiply" />
          <h1 className="mt-s12 text-heading-sm">Panel de administración</h1>
        </div>

        {sessionExpired && !serverError && (
          <p role="status" className="mt-s24 rounded-[var(--radius-control)] bg-paper px-s18 py-s12 text-body">
            Tu sesión venció. Volvé a ingresar.
          </p>
        )}

        <form noValidate onSubmit={handleSubmit} className="mt-s36 flex flex-col gap-s24">
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="username"
            autoFocus
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />
          <Input
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={72}
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
          <ErrorMessage error={serverError} />
          <TextButton type="submit" variant="solid" loading={submitting} loadingText="Ingresando…" className="w-full">
            Ingresar
          </TextButton>
        </form>

        <Link to="/" className="link mt-s36 inline-block text-small text-muted">
          ← Volver a la tienda
        </Link>
      </div>
    </main>
  )
}
