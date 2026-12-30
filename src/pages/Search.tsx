import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert, Button, Field } from '../components/form'
import { ApiError, api } from '../lib/api'
import { formatMs } from '../lib/format'

interface SearchResult {
  meeting_id: string
  meeting_title: string
  segment_id: string
  seq: number
  original_text: string
  translated_text: string | null
  edited_text: string | null
  speaker: string | null
  start_ms: number
  end_ms: number
}

interface SearchResponse {
  results: SearchResult[]
  limit: number
  offset: number
}

const PAGE_SIZE = 20
const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'

function parseOffset(value: string | null): number {
  const n = Number.parseInt(value ?? '0', 10)
  if (Number.isNaN(n) || n < 0) return 0
  return n
}

function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const qParam = (searchParams.get('q') ?? '').trim()
  const offset = parseOffset(searchParams.get('offset'))

  const [input, setInput] = useState(qParam)
  const [prevQParam, setPrevQParam] = useState(qParam)
  const [results, setResults] = useState<SearchResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(qParam.length > 0)
  const [loading, setLoading] = useState(qParam.length > 0)
  const [reloadKey, setReloadKey] = useState(0)

  const requestKey = `${qParam}\u0000${offset}\u0000${reloadKey}`
  const [prevRequestKey, setPrevRequestKey] = useState(requestKey)

  // Sync input when URL q changes (back/forward). Render-time state sync avoids
  // calling setState inside an effect (lint rule).
  if (qParam !== prevQParam) {
    setPrevQParam(qParam)
    setInput(qParam)
  }
  // Keep loading active whenever the URL/query driving the fetch changes.
  if (requestKey !== prevRequestKey) {
    setPrevRequestKey(requestKey)
    if (qParam) {
      setLoading(true)
      setError(null)
    }
  }

  useEffect(() => {
    if (!qParam) return

    let cancelled = false

    const run = async () => {
      try {
        const data = await api<SearchResponse>(
          `/search?q=${encodeURIComponent(qParam)}&limit=${PAGE_SIZE}&offset=${offset}`,
        )
        if (cancelled) return
        setResults(data.results)
        setError(null)
        setHasSearched(true)
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.code === 'validation_error') {
          setError('Check your search query and try again.')
        } else {
          setError('Could not load search results.')
        }
        setResults([])
        setHasSearched(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [qParam, offset, reloadKey])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextQ = input.trim()
    if (!nextQ) {
      setSearchParams({})
      setInput('')
      setResults([])
      setError(null)
      setHasSearched(false)
      setLoading(false)
      return
    }
    // Trigger load for same-query resubmits.
    if (nextQ === qParam && offset === 0) {
      setLoading(true)
      setError(null)
      setHasSearched(true)
      setReloadKey((value) => value + 1)
      return
    }
    setLoading(true)
    setError(null)
    setHasSearched(true)
    setSearchParams({ q: nextQ })
  }

  const goPrev = () => {
    const nextOffset = Math.max(0, offset - PAGE_SIZE)
    setLoading(true)
    setError(null)
    setSearchParams({ q: qParam, offset: String(nextOffset) })
  }

  const goNext = () => {
    setLoading(true)
    setError(null)
    setSearchParams({ q: qParam, offset: String(offset + PAGE_SIZE) })
  }

  const retry = () => {
    setLoading(true)
    setError(null)
    setReloadKey((value) => value + 1)
  }

  const showIdle = !qParam
  const canPrev = offset > 0
  const canNext = results.length === PAGE_SIZE

  return (
    <div className="mx-auto w-full max-w-4xl py-10">
      <p className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent">
        Workspace
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-text">
        Search
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Search across meeting transcripts.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 flex items-end gap-3 max-[900px]:flex-col max-[900px]:items-stretch"
      >
        <div className="min-w-0 flex-1">
          <Field label="Query" htmlFor="search-query">
            <input
              id="search-query"
              name="q"
              type="text"
              placeholder="Search transcripts"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
          </Field>
        </div>
        <Button type="submit" className="shrink-0">
          Search
        </Button>
      </form>

      <div className="mt-10">
        {loading ? (
          <p className="text-sm text-muted">Loading</p>
        ) : error ? (
          <div className="space-y-4">
            <Alert kind="error">{error}</Alert>
            <Button type="button" variant="ghost" onClick={retry}>
              Retry
            </Button>
          </div>
        ) : showIdle ? (
          <p className="text-sm text-muted">Enter a search term to find transcript segments.</p>
        ) : hasSearched && results.length === 0 ? (
          <p className="text-sm text-muted">No results.</p>
        ) : results.length > 0 ? (
          <>
            <div className="flex flex-col gap-2">
              {results.map((result) => {
                const displayText = result.edited_text ?? result.original_text
                const showTranslation =
                  result.translated_text !== null &&
                  result.translated_text !== displayText

                return (
                  <div key={result.segment_id} className="bg-surface p-4">
                    <Link
                      to={`/app/meetings/${result.meeting_id}`}
                      className={`font-body text-sm font-semibold text-accent transition-colors duration-200 ${ease} hover:text-text`}
                    >
                      {result.meeting_title}
                    </Link>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Seq {result.seq}
                      {result.speaker ? (
                        <>
                          <span className="mx-2 text-muted/60">&middot;</span>
                          {result.speaker}
                        </>
                      ) : null}
                      <span className="mx-2 text-muted/60">&middot;</span>
                      {formatMs(result.start_ms)}–{formatMs(result.end_ms)}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-text">
                      {displayText}
                    </p>
                    {showTranslation ? (
                      <p className="mt-2 text-[0.9rem] italic leading-relaxed text-muted">
                        {result.translated_text}
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted">
                {offset + 1}–{offset + results.length}
              </p>
              <div className="flex items-center gap-3">
                <Button type="button" variant="ghost" disabled={!canPrev} onClick={goPrev}>
                  Previous
                </Button>
                <Button type="button" variant="ghost" disabled={!canNext} onClick={goNext}>
                  Next
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}

export default Search
