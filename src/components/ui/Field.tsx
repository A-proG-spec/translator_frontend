import {
  cloneElement,
  isValidElement,
  type ReactNode,
} from 'react'
import { ease } from '../../lib/constants'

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

export default Field