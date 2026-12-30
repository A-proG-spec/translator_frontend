import { API_BASE_URL } from './constants'

const TOKEN_STORAGE_KEY = 'lexicon.accessToken'
export const TOKEN_CHANGE_EVENT = 'lexicon:token-change'

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY)
    } catch {
      return null
    }
  },

  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } catch {
      // Ignore storage errors and still notify listeners.
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(TOKEN_CHANGE_EVENT))
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    } catch {
      // Ignore storage errors and still notify listeners.
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(TOKEN_CHANGE_EVENT))
    }
  },
}

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(status: number, code: string, details?: unknown) {
    super(code)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const SKIP_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/verify-otp',
  '/auth/resend-otp',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
  '/auth/logout',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export async function toApiError(response: Response): Promise<ApiError> {
  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  const record = isRecord(payload) ? payload : {}
  const code =
    typeof record.error === 'string' ? record.error : 'request_failed'

  return new ApiError(response.status, code, record.details)
}

let refreshPromise: Promise<string | null> | null = null

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        })
        if (!response.ok) return null

        const data = (await response.json()) as { accessToken?: unknown }
        if (typeof data.accessToken !== 'string' || !data.accessToken) {
          return null
        }

        tokenStore.set(data.accessToken)
        return data.accessToken
      } catch {
        return null
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

async function request<T>(
  path: string,
  opts: RequestInit,
  canRetry: boolean,
): Promise<T> {
  const headers = new Headers(opts.headers)

  // Auto-set JSON content type when a string body is provided.
  if (
    opts.body !== undefined &&
    typeof opts.body === 'string' &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json')
  }

  const token = tokenStore.get()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...opts,
    headers,
    credentials: 'include',
  })

  const pathname = path.split('?')[0]
  if (response.status === 401 && canRetry && !SKIP_REFRESH_PATHS.has(pathname)) {
    const refreshedToken = await refreshAccessToken()
    if (refreshedToken) {
      return request<T>(path, opts, false)
    }
    tokenStore.clear()
    throw await toApiError(response)
  }

  if (!response.ok) {
    throw await toApiError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

/**
 * Low-level JSON request helper. Prefer the named functions in
 * `lib/api/auth.ts`, `lib/api/meetings.ts`, etc. Use this directly only for
 * ad-hoc endpoints that don't have a named wrapper yet.
 */
export async function api<T>(
  path: string,
  opts: RequestInit = {},
): Promise<T> {
  return request<T>(path, opts, true)
}

/** POST helper that JSON-encodes the body. */
export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return api<T>(path, { method: 'POST', body: JSON.stringify(body) })
}

/** PATCH helper that JSON-encodes the body. */
export function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return api<T>(path, { method: 'PATCH', body: JSON.stringify(body) })
}