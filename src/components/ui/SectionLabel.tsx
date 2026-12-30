import type { ReactNode } from 'react'

interface SectionLabelProps {
  id?: string
  children: ReactNode
  muted?: boolean
}

export function SectionLabel({ id, children, muted = false }: SectionLabelProps) {
  return (
    <p
      id={id}
      className={`font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] ${
        muted ? 'text-muted' : 'text-accent'
      }`}
    >
      {children}
    </p>
  )
}

export default SectionLabel