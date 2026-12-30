import type { ReactNode } from 'react'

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

export default AuthCard