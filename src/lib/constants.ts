export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:4000'
).replace(/\/+$/, '')

export const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws')

export const PAGE_SIZE = 20

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const LANG_PATTERN = /^[a-z]{2,3}$/

/** Shared Tailwind transition timing class. */
export const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'

/** Shared accent link class used across pages. */
export const linkClass = `inline-flex font-body text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors duration-200 ${ease} hover:text-text`