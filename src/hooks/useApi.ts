import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../lib/http'
import { mapApiError } from '../lib/error'

export interface UseApiResult<T> {
  data: T | null
  loading: boolean
  error: string | null
  /** Re-run the fetcher. Useful for Retry buttons. */
  refetch: () => void
}

/**
 * Run an async fetcher on mount (and whenever `deps` change), tracking
 * loading and error state. Cancels in-flight results on unmount or when
 * deps change so stale responses can't overwrite newer state.
 *
 * `fetcher` is read through a ref so it does not need to be memoized —
 * only `deps` control when it re-runs. The ref is updated inside an effect
 * (not during render) to satisfy react-hooks/refs.
 */
export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: ReadonlyArray<unknown>,
): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Track which request key the last completed fetch corresponds to.
  // `loading` is derived: true until the current key has a completed result.
  const requestKey = JSON.stringify([...deps, reloadKey])
  const [settledKey, setSettledKey] = useState<string | null>(null)
  const loading = settledKey !== requestKey

  // Keep the latest fetcher without making it a dependency.
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const result = await fetcherRef.current()
        if (cancelled) return
        setData(result)
        setError(null)
      } catch (err) {
        if (cancelled) return
        // 404 is often "expected" — callers can inspect data === null.
        if (err instanceof ApiError && err.status === 404) {
          setData(null)
          setError(null)
        } else {
          setError(mapApiError(err))
        }
      } finally {
        if (!cancelled) setSettledKey(requestKey)
      }
    })()

    return () => {
      cancelled = true
    }
    // requestKey captures deps + reloadKey; fetcherRef is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey])

  const refetch = useCallback(() => {
    setReloadKey((value) => value + 1)
  }, [])

  return { data, loading, error, refetch }
}

export default useApi