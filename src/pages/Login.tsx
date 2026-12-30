import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, AuthCard, Button, Field } from '../components/form'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../lib/api'

const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'
const linkClass = `font-body text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors duration-200 ${ease} hover:text-text`

type LoginError =
  | 'invalid_credentials'
  | 'email_not_verified'
  | 'too_many_attempts'
  | 'generic'

const errorMessages: Record<LoginError, string> = {
  invalid_credentials: 'Email or password is incorrect.',
  email_not_verified: 'Verify your email before signing in.',
  too_many_attempts: 'Too many attempts. Try again later.',
  generic: 'Something went wrong.',
}

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname ?? '/app'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string
    password?: string
  }>({})
  const [error, setError] = useState<LoginError | null>(null)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return

    const trimmedEmail = email.trim()
    const nextErrors: { email?: string; password?: string } = {}
    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!password) {
      nextErrors.password = 'Enter your password.'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setError(null)
    setPending(true)
    try {
      await login(trimmedEmail, password)
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (
          err.code === 'invalid_credentials' ||
          err.code === 'email_not_verified' ||
          err.code === 'too_many_attempts'
        ) {
          setError(err.code)
        } else {
          setError('generic')
        }
      } else {
        setError('generic')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
      <AuthCard title="Sign In" subtitle="Access your Lexicon workspace.">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {error && (
            <div className="space-y-3">
              <Alert kind="error">{errorMessages[error]}</Alert>
              {error === 'email_not_verified' && (
                <Link
                  to={`/verify-otp?email=${encodeURIComponent(email.trim())}`}
                  className={linkClass}
                >
                  Verify your email
                </Link>
              )}
            </div>
          )}

          <Field label="Email" htmlFor="login-email" error={fieldErrors.email}>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (fieldErrors.email) {
                  setFieldErrors((current) => ({ ...current, email: undefined }))
                }
              }}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="login-password"
            error={fieldErrors.password}
          >
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((current) => ({
                    ...current,
                    password: undefined,
                  }))
                }
              }}
            />
          </Field>

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Working' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Link to="/register" className={linkClass}>
            Create an account
          </Link>
          <Link to="/forgot-password" className={linkClass}>
            Forgot password
          </Link>
        </div>
      </AuthCard>
    </main>
  )
}

export default Login
