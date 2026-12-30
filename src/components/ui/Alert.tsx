import type { ReactNode } from 'react'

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

export default Alert