import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, AuthCard, Button, Field } from '../components/form'
import { ApiError, api } from '../lib/api'

const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'
const linkClass = `font-body text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors duration-200 ${ease} hover:text-text`

interface RegisterFieldErrors {
  email?: string
  password?: string
  confirmPassword?: string
}

function Register() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return

    const trimmedEmail = email.trim()
    const nextErrors: RegisterFieldErrors = {}

    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    } else if (password.length > 128) {
      nextErrors.password = 'Password must be at most 128 characters.'
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setFormError(null)
    setPending(true)
    try {
      await api<{ message: string }>('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      })
      navigate(`/verify-otp?email=${encodeURIComponent(trimmedEmail)}`)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'too_many_attempts') {
        setFormError('Too many attempts. Try again later.')
      } else if (err instanceof ApiError && err.code === 'validation_error') {
        setFormError('Check your email and password, then try again.')
      } else {
        setFormError('Something went wrong.')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
      <AuthCard title="Create Account" subtitle="Set up your Lexicon account.">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && <Alert kind="error">{formError}</Alert>}

          <Field label="Email" htmlFor="register-email" error={fieldErrors.email}>
            <input
              id="register-email"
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
            htmlFor="register-password"
            error={fieldErrors.password}
          >
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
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

          <Field
            label="Confirm Password"
            htmlFor="register-confirm-password"
            error={fieldErrors.confirmPassword}
          >
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((current) => ({
                    ...current,
                    confirmPassword: undefined,
                  }))
                }
              }}
            />
          </Field>

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Working' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-6 text-xs leading-relaxed text-muted">
          If the email is valid, a verification code has been sent.
        </p>
        <div className="mt-4">
          <Link to="/login" className={linkClass}>
            Already have an account
          </Link>
        </div>
      </AuthCard>
    </main>
  )
}

export default Register
