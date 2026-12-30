import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import PageHeader from '../components/layout/PageHeader'
import { useApi } from '../hooks/useApi'
import { searchSegments } from '../lib/api/search'
import { formatMs } from '../lib/format'
import { PAGE_SIZE, ease } from '../lib/constants'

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
  const [hasSearched, setHasSearched] = useState(qParam.length > 0)

  const { data, loading, error, refetch } = useApi(
    () =>
      qParam
        ? searchSegments(qParam, PAGE_SIZE, offset)
        : Promise.resolve({ results: [], limit: PAGE_SIZE, offset }),
    [qParam, offset],
  )

  const results = data?.results ?? []

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextQ = input.trim()
    if (!nextQ) {
      setSearchParams({})
      setInput('')
      setHasSearched(false)
      return
    }
    setHasSearched(true)
    if (nextQ === qParam && offset === 0) {
      refetch()
      return
    }
    setSearchParams({ q: nextQ })
  }

  const goPrev = () => {
    setSearchParams({
      q: qParam,
      offset: String(Math.max(0, offset - PAGE_SIZE)),
    })
  }

  const goNext = () => {
    setSearchParams({ q: qParam, offset: String(offset + PAGE_SIZE) })
  }

  const showIdle = !qParam
  const canPrev = offset > 0
  const canNext = results.length === PAGE_SIZE

  return (
    <div className="mx-auto w-full max-w-4xl py-10">
      <PageHeader
        eyebrow="Workspace"
        title="Search"
        subtitle="Search across meeting transcripts."
      />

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
            <Button type="button" variant="ghost" onClick={refetch}>
              Retry
            </Button>
          </div>
        ) : showIdle ? (
          <p className="text-sm text-muted">
            Enter a search term to find transcript segments.
          </p>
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