import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { AuthCard } from '../../components/ui/AuthCard'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { forgotPassword } from '../../lib/api/auth'
import { ApiError } from '../../lib/http'
import { EMAIL_PATTERN, linkClass } from '../../lib/constants'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>(undefined)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setEmailError('Enter your email address.')
      return
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.')
      return
    }

    setEmailError(undefined)
    setFormError(null)
    setPending(true)
    try {
      await forgotPassword(trimmedEmail)
      setSent(true)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'too_many_attempts') {
        setFormError('Too many attempts. Try again later.')
      } else {
        setFormError('Something went wrong.')
      }
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
        <AuthCard
          title="Forgot Password"
          subtitle="Check your inbox for a reset link."
        >
          <div className="space-y-6">
            <Alert kind="success">
              If the email is valid, a password reset link has been sent.
            </Alert>
            <Link to="/login" className={linkClass}>
              Back to login
            </Link>
          </div>
        </AuthCard>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
      <AuthCard
        title="Forgot Password"
        subtitle="Enter your email and we will send you a reset link."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && <Alert kind="error">{formError}</Alert>}

          <Field label="Email" htmlFor="forgot-email" error={emailError}>
            <input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (emailError) setEmailError(undefined)
              }}
            />
          </Field>

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Working' : 'Send Reset Link'}
          </Button>
        </form>

        <div className="mt-6">
          <Link to="/login" className={linkClass}>
            Back to login
          </Link>
        </div>
      </AuthCard>
    </main>
  )
}

export default ForgotPassword