import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, AuthCard, Button, Field } from '../components/form'
import { ApiError, api } from '../lib/api'

const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'
const linkClass = `font-body text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors duration-200 ${ease} hover:text-text`

interface ResetFieldErrors {
  password?: string
  confirmPassword?: string
}

function ResetPassword() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ResetFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [invalidToken, setInvalidToken] = useState(false)
  const [pending, setPending] = useState(false)
  const [success, setSuccess] = useState(false)

  if (!token) {
    return (
      <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
        <AuthCard
          title="Reset Password"
          subtitle="Choose a new password for your account."
        >
          <div className="space-y-6">
            <Alert kind="error">Missing reset token.</Alert>
            <Link to="/forgot-password" className={linkClass}>
              Request a new reset link
            </Link>
          </div>
        </AuthCard>
      </main>
    )
  }

  if (success) {
    return (
      <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
        <AuthCard
          title="Reset Password"
          subtitle="Your password has been updated."
        >
          <div className="space-y-6">
            <Alert kind="success">Password has been reset.</Alert>
            <Button
              type="button"
              className="w-full"
              onClick={() => navigate('/login')}
            >
              Go to login
            </Button>
          </div>
        </AuthCard>
      </main>
    )
  }

  if (invalidToken) {
    return (
      <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
        <AuthCard
          title="Reset Password"
          subtitle="This reset link cannot be used."
        >
          <div className="space-y-6">
            <Alert kind="error">
              This reset link is invalid or has expired.
            </Alert>
            <Link to="/forgot-password" className={linkClass}>
              Request a new reset link
            </Link>
          </div>
        </AuthCard>
      </main>
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return

    const nextErrors: ResetFieldErrors = {}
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
      await api<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      setSuccess(true)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'invalid_token') {
        setInvalidToken(true)
      } else if (err instanceof ApiError && err.code === 'too_many_attempts') {
        setFormError('Too many attempts. Try again later.')
      } else {
        setFormError('Something went wrong.')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
      <AuthCard
        title="Reset Password"
        subtitle="Choose a new password for your account."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && <Alert kind="error">{formError}</Alert>}

          <Field
            label="New Password"
            htmlFor="reset-password"
            error={fieldErrors.password}
          >
            <input
              id="reset-password"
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
            htmlFor="reset-confirm-password"
            error={fieldErrors.confirmPassword}
          >
            <input
              id="reset-confirm-password"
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
            {pending ? 'Working' : 'Reset Password'}
          </Button>
        </form>

        <div className="mt-6">
          <Link to="/forgot-password" className={linkClass}>
            Request a new reset link
          </Link>
        </div>
      </AuthCard>
    </main>
  )
}

export default ResetPassword
