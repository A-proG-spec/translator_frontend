import { API_BASE_URL } from '../constants'
import { ApiError, refreshAccessToken, toApiError, tokenStore } from '../http'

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
  if (response.status === 401) {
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

// Re-export for callers that catch ApiError from export calls.
export { ApiError }