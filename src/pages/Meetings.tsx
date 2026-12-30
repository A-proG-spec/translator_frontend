import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Button, Field } from '../components/form'
import { ApiError, api } from '../lib/api'

interface Meeting {
  id: string
  title: string
  sourceLang: string
  targetLang: string
  status: 'recording' | 'finalizing' | 'completed'
  startedAt: string
  endedAt: string | null
}

interface MeetingsResponse {
  items: Meeting[]
  total: number
  limit: number
  offset: number
}

interface CreateFieldErrors {
  title?: string
  sourceLang?: string
  targetLang?: string
}

const LANG_PATTERN = /^[a-z]{2,3}$/
const PAGE_SIZE = 20
const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'

const linkClass = `font-body text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors duration-200 ${ease} hover:text-text`

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function statusLabel(status: Meeting['status']): string {
  switch (status) {
    case 'recording':
      return 'Recording'
    case 'finalizing':
      return 'Finalizing'
    case 'completed':
      return 'Completed'
  }
}

function Meetings() {
  const [items, setItems] = useState<Meeting[]>([])
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const retryLoad = () => {
    setLoading(true)
    setLoadError(null)
    setReloadKey((value) => value + 1)
  }

  const [panelOpen, setPanelOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [sourceLang, setSourceLang] = useState('')
  const [targetLang, setTargetLang] = useState('')
  const [fieldErrors, setFieldErrors] = useState<CreateFieldErrors>({})
  const [createError, setCreateError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let cancelled = false

    const loadMeetings = async () => {
      try {
        const data = await api<MeetingsResponse>(
          `/meetings?limit=${PAGE_SIZE}&offset=${offset}`,
        )
        if (cancelled) return
        setItems(data.items)
        setTotal(data.total)
        setLoadError(null)
      } catch {
        if (cancelled) return
        setLoadError('Could not load meetings.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadMeetings()

    return () => {
      cancelled = true
    }
  }, [offset, reloadKey])

  const openPanel = () => {
    setPanelOpen(true)
    setCreateError(null)
  }

  const closePanel = () => {
    setPanelOpen(false)
    setCreateError(null)
    setFieldErrors({})
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (creating) return

    const trimmedTitle = title.trim()
    const src = sourceLang.trim().toLowerCase()
    const tgt = targetLang.trim().toLowerCase()
    const nextErrors: CreateFieldErrors = {}

    if (!trimmedTitle) {
      nextErrors.title = 'Enter a meeting title.'
    }
    if (!LANG_PATTERN.test(src)) {
      nextErrors.sourceLang = 'Use a 2-3 letter language code (e.g. en).'
    }
    if (!LANG_PATTERN.test(tgt)) {
      nextErrors.targetLang = 'Use a 2-3 letter language code (e.g. fr).'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setCreateError(null)
    setCreating(true)
    try {
      const data = await api<{ meeting: Meeting }>('/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: trimmedTitle,
          sourceLang: src,
          targetLang: tgt,
        }),
      })

      setTitle('')
      setSourceLang('')
      setTargetLang('')
      setFieldErrors({})
      setPanelOpen(false)

      if (offset === 0) {
        setItems((current) => [data.meeting, ...current].slice(0, PAGE_SIZE))
        setTotal((current) => current + 1)
      } else {
        // Return to first page so the newly created meeting is visible at top.
        setOffset(0)
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation_error') {
        setCreateError('Check the meeting details and try again.')
      } else if (err instanceof ApiError && err.code === 'too_many_attempts') {
        setCreateError('Too many attempts. Try again later.')
      } else {
        setCreateError('Could not create meeting.')
      }
    } finally {
      setCreating(false)
    }
  }

  const showingStart = total === 0 ? 0 : offset + 1
  const showingEnd = Math.min(offset + items.length, total)
  const canPrev = offset > 0
  const canNext = offset + PAGE_SIZE < total

  const goPrev = () => {
    setLoading(true)
    setLoadError(null)
    setOffset((value) => Math.max(0, value - PAGE_SIZE))
  }

  const goNext = () => {
    setLoading(true)
    setLoadError(null)
    setOffset((value) => value + PAGE_SIZE)
  }

  return (
    <div className="mx-auto w-full max-w-4xl py-10">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent">
            Workspace
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-text">
            Meetings
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Create a meeting and keep track of your live translation sessions.
          </p>
        </div>
        <Button
          type="button"
          onClick={panelOpen ? closePanel : openPanel}
          className="shrink-0"
        >
          {panelOpen ? 'Close' : 'New Meeting'}
        </Button>
      </div>

      {panelOpen && (
        <div className="mt-8 bg-surface p-6">
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-text">
            New Meeting
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Set a title and the source and target languages for this session.
          </p>

          <form onSubmit={handleCreate} noValidate className="mt-6 space-y-5">
            {createError && <Alert kind="error">{createError}</Alert>}

            <Field label="Title" htmlFor="meeting-title" error={fieldErrors.title}>
              <input
                id="meeting-title"
                name="title"
                type="text"
                placeholder="Weekly standup"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value)
                  if (fieldErrors.title) {
                    setFieldErrors((current) => ({ ...current, title: undefined }))
                  }
                }}
              />
            </Field>

            <div className="grid gap-5 max-[900px]:grid-cols-1 grid-cols-2">
              <div>
                <Field
                  label="Source Language"
                  htmlFor="meeting-source"
                  error={fieldErrors.sourceLang}
                >
                  <input
                    id="meeting-source"
                    name="sourceLang"
                    type="text"
                    placeholder="en"
                    maxLength={3}
                    value={sourceLang}
                    onChange={(event) => {
                      setSourceLang(event.target.value)
                      if (fieldErrors.sourceLang) {
                        setFieldErrors((current) => ({
                          ...current,
                          sourceLang: undefined,
                        }))
                      }
                    }}
                  />
                </Field>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  2-3 letter language code
                </p>
              </div>

              <div>
                <Field
                  label="Target Language"
                  htmlFor="meeting-target"
                  error={fieldErrors.targetLang}
                >
                  <input
                    id="meeting-target"
                    name="targetLang"
                    type="text"
                    placeholder="fr"
                    maxLength={3}
                    value={targetLang}
                    onChange={(event) => {
                      setTargetLang(event.target.value)
                      if (fieldErrors.targetLang) {
                        setFieldErrors((current) => ({
                          ...current,
                          targetLang: undefined,
                        }))
                      }
                    }}
                  />
                </Field>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  2-3 letter language code
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={creating}>
                {creating ? 'Working' : 'Create Meeting'}
              </Button>
              <Button type="button" variant="ghost" onClick={closePanel}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="mt-10">
        {loading ? (
          <p className="text-sm text-muted">Loading</p>
        ) : loadError ? (
          <div className="space-y-4">
            <Alert kind="error">{loadError}</Alert>
            <Button
              type="button"
              variant="ghost"
              onClick={retryLoad}
            >
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-surface px-6 py-14 text-center">
            <p className="text-sm text-muted">No meetings yet.</p>
            <Button type="button" className="mt-6" onClick={openPanel}>
              Create your first meeting
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {items.map((meeting) => (
                <div
                  key={meeting.id}
                  className="flex flex-wrap items-center justify-between gap-4 bg-surface p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-body text-base font-semibold text-text">
                      {meeting.title}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {meeting.sourceLang} &rarr; {meeting.targetLang}
                      <span className="mx-2 text-muted/60">&middot;</span>
                      {statusLabel(meeting.status)}
                      <span className="mx-2 text-muted/60">&middot;</span>
                      {formatDate(meeting.startedAt)}
                    </p>
                  </div>
                  <Link to={`/app/meetings/${meeting.id}`} className={linkClass}>
                    Open
                  </Link>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted">
                Showing {showingStart}–{showingEnd} of {total}
              </p>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!canPrev}
                  onClick={goPrev}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!canNext}
                  onClick={goNext}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Meetings
