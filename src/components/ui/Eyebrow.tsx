import type { ReactNode } from 'react'

interface EyebrowProps {
  children: ReactNode
  className?: string
}

export function Eyebrow({ children, className = '' }: EyebrowProps) {
  return (
    <p
      className={`font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent ${className}`}
    >
      {children}
    </p>
  )
}

export default Eyebrow