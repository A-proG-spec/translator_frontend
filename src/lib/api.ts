const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:4000'
).replace(/\/+$/, '')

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

async function toApiError(response: Response): Promise<ApiError> {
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

function refreshAccessToken(): Promise<string | null> {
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

export async function api<T>(
  path: string,
  opts: RequestInit = {},
): Promise<T> {
  return request<T>(path, opts, true)
}

export type ExportFormat = 'markdown' | 'json' | 'srt'

function exportExtension(format: ExportFormat): string {
  switch (format) {
    case 'markdown':
      return 'md'
    case 'json':
      return 'json'
    case 'srt':
      return 'srt'
  }
}

function filenameFromContentDisposition(
  value: string | null,
  fallback: string,
): string {
  if (!value) return fallback

  const utf8Match = value.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1])
    } catch {
      return utf8Match[1]
    }
  }

  const quotedMatch = value.match(/filename="?([^";]+)"?/i)
  if (quotedMatch?.[1]) {
    return quotedMatch[1]
  }

  return fallback
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.style.display = 'none'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function exportMeetingFile(
  id: string,
  format: ExportFormat,
): Promise<void> {
  const path = `/export/${encodeURIComponent(id)}?format=${format}`
  const pathname = path.split('?')[0]

  const doFetch = async (): Promise<Response> => {
    const headers = new Headers()
    const token = tokenStore.get()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    return fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers,
      credentials: 'include',
    })
  }

  let response = await doFetch()
  if (response.status === 401 && !SKIP_REFRESH_PATHS.has(pathname)) {
    const refreshedToken = await refreshAccessToken()
    if (refreshedToken) {
      response = await doFetch()
    } else {
      tokenStore.clear()
      throw await toApiError(response)
    }
  }

  if (!response.ok) {
    throw await toApiError(response)
  }

  const blob = await response.blob()
  const fallback = `meeting-${id}.${exportExtension(format)}`
  const filename = filenameFromContentDisposition(
    response.headers.get('Content-Disposition'),
    fallback,
  )
  triggerBlobDownload(blob, filename)
}
