import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, AuthCard, Button, Field } from '../components/form'
import { ApiError, api } from '../lib/api'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESEND_COOLDOWN_SECONDS = 30

interface VerifyFieldErrors {
  email?: string
  code?: string
}

interface Feedback {
  kind: 'error' | 'success'
  message: string
}

function VerifyOtp() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const emailFromQuery = searchParams.get('email')?.trim() ?? ''
  const needsEmail = emailFromQuery.length === 0

  const [emailInput, setEmailInput] = useState('')
  const [code, setCode] = useState('')
  const [fieldErrors, setFieldErrors] = useState<VerifyFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [resendPending, setResendPending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendFeedback, setResendFeedback] = useState<Feedback | null>(null)

  const email = needsEmail ? emailInput.trim() : emailFromQuery

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setTimeout(() => {
      setResendCooldown((seconds) => Math.max(0, seconds - 1))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [resendCooldown])

  const validateEmail = (): boolean => {
    if (!needsEmail) return true
    if (!email) {
      setFieldErrors((current) => ({ ...current, email: 'Enter your email address.' }))
      return false
    }
    if (!EMAIL_PATTERN.test(email)) {
      setFieldErrors((current) => ({
        ...current,
        email: 'Enter a valid email address.',
      }))
      return false
    }
    return true
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return

    const nextErrors: VerifyFieldErrors = {}
    if (needsEmail) {
      if (!email) {
        nextErrors.email = 'Enter your email address.'
      } else if (!EMAIL_PATTERN.test(email)) {
        nextErrors.email = 'Enter a valid email address.'
      }
    }
    if (!/^\d{6}$/.test(code)) {
      nextErrors.code = 'Enter the 6-digit code.'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setFormError(null)
    setPending(true)
    try {
      const data = await api<{ message?: string }>('/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      })
      setSuccessMessage(
        data.message ?? 'Email verified. You can now log in.',
      )
    } catch (err) {
      if (err instanceof ApiError && err.code === 'invalid_code') {
        setFormError('Invalid or expired code.')
      } else if (err instanceof ApiError && err.code === 'too_many_attempts') {
        setFormError('Too many attempts. Try again later.')
      } else {
        setFormError('Something went wrong.')
      }
    } finally {
      setPending(false)
    }
  }

  const handleResend = async () => {
    if (resendPending || resendCooldown > 0) return
    setFieldErrors((current) => ({ ...current, email: undefined }))
    if (!validateEmail()) return

    setResendFeedback(null)
    setResendPending(true)
    setResendCooldown(RESEND_COOLDOWN_SECONDS)
    try {
      const data = await api<{ message?: string }>('/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      setResendFeedback({
        kind: 'success',
        message:
          data.message ??
          'If the email is valid, a verification code has been sent.',
      })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'too_many_attempts') {
        setResendFeedback({
          kind: 'error',
          message: 'Too many attempts. Try again later.',
        })
      } else {
        setResendFeedback({ kind: 'error', message: 'Something went wrong.' })
      }
    } finally {
      setResendPending(false)
    }
  }

  if (successMessage) {
    return (
      <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
        <AuthCard
          title="Verify Email"
          subtitle="Your email verification is complete."
        >
          <div className="space-y-6">
            <Alert kind="success">{successMessage}</Alert>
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

  return (
    <main className="flex min-h-screen flex-col bg-bg px-6 font-body text-text">
      <AuthCard
        title="Verify Email"
        subtitle="Enter the six-digit code sent to your inbox."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && <Alert kind="error">{formError}</Alert>}

          {needsEmail ? (
            <Field
              label="Email"
              htmlFor="verify-email"
              error={fieldErrors.email}
            >
              <input
                id="verify-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={emailInput}
                onChange={(event) => {
                  setEmailInput(event.target.value)
                  if (fieldErrors.email) {
                    setFieldErrors((current) => ({
                      ...current,
                      email: undefined,
                    }))
                  }
                }}
              />
            </Field>
          ) : (
            <p className="text-sm leading-relaxed text-muted">
              Verification code sent to{' '}
              <span className="text-text">{emailFromQuery}</span>
            </p>
          )}

          <Field
            label="Verification Code"
            htmlFor="verify-code"
            error={fieldErrors.code}
          >
            <input
              id="verify-code"
              name="code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              pattern={'\\d{6}'}
              autoComplete="one-time-code"
              placeholder="000000"
              value={code}
              className="tracking-[0.35em]"
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                if (fieldErrors.code) {
                  setFieldErrors((current) => ({ ...current, code: undefined }))
                }
              }}
            />
          </Field>

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Working' : 'Verify Email'}
          </Button>

          <div className="space-y-3">
            <Button
              type="button"
              variant="ghost"
              disabled={resendPending || resendCooldown > 0}
              onClick={() => void handleResend()}
              className="w-full"
            >
              {resendPending
                ? 'Working'
                : resendCooldown > 0
                  ? `Resend code (${resendCooldown}s)`
                  : 'Resend code'}
            </Button>
            {resendFeedback && (
              <Alert kind={resendFeedback.kind}>
                {resendFeedback.message}
              </Alert>
            )}
          </div>
        </form>
      </AuthCard>
    </main>
  )
}

export default VerifyOtp
