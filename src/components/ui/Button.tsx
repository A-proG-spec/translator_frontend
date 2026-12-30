import type { ButtonHTMLAttributes } from 'react'
import { ease } from '../../lib/constants'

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

export default Button