import {
  cloneElement,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'

const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'
const inputClass = `w-full bg-surface px-4 py-3 font-body text-sm text-text outline-none transition-colors duration-200 ${ease} placeholder:text-muted/60 focus:bg-card focus:ring-1 focus:ring-accent disabled:cursor-not-allowed disabled:opacity-50`

interface FieldProps {
  label: string
  htmlFor: string
  error?: string
  children: ReactNode
}

export function Field({ label, htmlFor, error, children }: FieldProps) {
  const input = isValidElement<{ className?: string }>(children)
    ? cloneElement(children, {
        className: `${inputClass}${
          children.props.className ? ` ${children.props.className}` : ''
        }`,
      })
    : children

  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block font-body text-[0.7rem] font-medium uppercase tracking-[0.16em] text-accent"
      >
        {label}
      </label>
      <div className="mt-2">{input}</div>
      {error && <p className="mt-2 text-xs text-[#C96E6E]">{error}</p>}
    </div>
  )
}

export type ButtonVariant = 'primary' | 'ghost' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-bg font-semibold hover:bg-text',
  ghost: 'bg-accent-dim text-accent hover:bg-accent hover:text-bg',
  danger: 'bg-[#3A1A1A] text-[#E8A0A0] hover:bg-[#5A2020]',
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center px-6 py-3 font-body text-sm transition-colors duration-200 ${ease} focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 ${buttonVariants[variant]} ${className}`}
      {...props}
    />
  )
}

interface AlertProps {
  kind: 'error' | 'success'
  children: ReactNode
}

export function Alert({ kind, children }: AlertProps) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`bg-surface px-4 py-3 text-sm leading-relaxed ${
        kind === 'error' ? 'text-[#E8A0A0]' : 'text-accent'
      }`}
    >
      {children}
    </div>
  )
}

interface AuthCardProps {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <div className="mx-auto my-16 w-full max-w-[420px] bg-surface p-10">
      <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-text">
        {title}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
      <div className="mt-8">{children}</div>
    </div>
  )
}
