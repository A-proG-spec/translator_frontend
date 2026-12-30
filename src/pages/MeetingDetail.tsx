import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, Field } from '../components/form'
import LiveSession, { type LiveSessionHandle } from '../components/LiveSession'
import { useAuth } from '../context/AuthContext'
import { ApiError, api, exportMeetingFile, type ExportFormat } from '../lib/api'
import { formatDate, formatMs } from '../lib/format'
import type { LiveActionItem, LiveSegment } from '../lib/ws'

interface Segment {
  id: string
  seq: number
  startMs: number
  endMs: number
  speaker: string | null
  originalText: string
  translatedText: string | null
  editedText: string | null
  isEdited: boolean
}

interface Summary {
  tldr: string
  keyPoints: string[]
  keywords: string[]
  generatedAt: string
}

interface ActionItem {
  id: string
  text: string
  owner: string | null
  dueDate: string | null
  confidence: number
  status: 'suggested' | 'confirmed' | 'dismissed'
  segmentId: string | null
}

interface Meeting {
  id: string
  title: string
  sourceLang: string
  targetLang: string
  status: 'recording' | 'finalizing' | 'completed'
  startedAt: string
  endedAt: string | null
  segments: Segment[]
  summary: Summary | null
  actionItems: ActionItem[]
}

interface SegmentDraft {
  editedText: string
  speaker: string
}

interface ActionDraft {
  owner: string
  dueDate: string
}

const ease = 'ease-[cubic-bezier(0.25,0.1,0.25,1)]'
const linkClass = `inline-flex font-body text-xs font-semibold uppercase tracking-[0.12em] text-accent transition-colors duration-200 ${ease} hover:text-text`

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

function actionStatusClass(status: ActionItem['status']): string {
  switch (status) {
    case 'suggested':
      return 'text-accent'
    case 'confirmed':
      return 'text-text'
    case 'dismissed':
      return 'text-muted line-through'
  }
}

function toDateInputValue(value: string | null): string {
  if (!value) return ''
  // Backend may return ISO datetime or YYYY-MM-DD; normalize for <input type="date">.
  return value.slice(0, 10)
}

function MeetingDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { accessToken } = useAuth()
  const liveRef = useRef<LiveSessionHandle | null>(null)
  const syncTimerRef = useRef<number | null>(null)

  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [loading, setLoading] = useState(Boolean(id))
  const [notFound, setNotFound] = useState(!id)
  const [error, setError] = useState<string | null>(null)

  const [titleEditing, setTitleEditing] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [titleSaving, setTitleSaving] = useState(false)
  const [titleError, setTitleError] = useState<string | null>(null)

  const [finalizing, setFinalizing] = useState(false)
  const [finalizeError, setFinalizeError] = useState<string | null>(null)

  const [deleteArmed, setDeleteArmed] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [exporting, setExporting] = useState<ExportFormat | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)

  const [editingSegmentId, setEditingSegmentId] = useState<string | null>(null)
  const [segmentDrafts, setSegmentDrafts] = useState<Record<string, SegmentDraft>>({})
  const [segmentSavingId, setSegmentSavingId] = useState<string | null>(null)
  const [segmentError, setSegmentError] = useState<string | null>(null)

  const [actionDrafts, setActionDrafts] = useState<Record<string, ActionDraft>>({})
  const [actionBusyId, setActionBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [liveError, setLiveError] = useState<string | null>(null)
  const [initialSeq, setInitialSeq] = useState(0)

  useEffect(() => {
    if (!id) return

    let cancelled = false

    const loadMeeting = async () => {
      try {
        const data = await api<{ meeting: Meeting }>(`/meetings/${id}`)
        if (cancelled) return
        setMeeting(data.meeting)
        setInitialSeq(
          data.meeting.segments.reduce((max, seg) => Math.max(max, seg.seq), 0),
        )
        setError(null)
        setNotFound(false)
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true)
          setMeeting(null)
        } else {
          setError('Could not load meeting.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadMeeting()

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(
    () => () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current)
        syncTimerRef.current = null
      }
    },
    [],
  )

  const syncFromServer = (meetingId: string) => {
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current)
    }
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null
      void api<{ meeting: Meeting }>(`/meetings/${meetingId}`)
        .then((data) => {
          setMeeting(data.meeting)
          setInitialSeq(
            data.meeting.segments.reduce((max, seg) => Math.max(max, seg.seq), 0),
          )
        })
        .catch(() => {
          // Keep the locally appended live segments on transient sync failure.
        })
    }, 400)
  }

  const handleLiveFinal = (segment: LiveSegment) => {
    setMeeting((current) => {
      if (!current) return current
      if (current.segments.some((existing) => existing.seq === segment.seq)) {
        return current
      }
      const appended: Segment = {
        id: `ws-${segment.seq}`,
        seq: segment.seq,
        startMs: segment.startMs,
        endMs: segment.endMs,
        speaker: segment.speaker,
        originalText: segment.originalText,
        translatedText: segment.translatedText,
        editedText: null,
        isEdited: false,
      }
      return {
        ...current,
        segments: [...current.segments, appended].sort((a, b) => a.seq - b.seq),
      }
    })
    // WS final frames have no segment UUID; refetch to map seq -> id for editing.
    if (id) syncFromServer(id)
  }

  const handleLiveAction = (item: LiveActionItem) => {
    setMeeting((current) => {
      if (!current) return current
      if (current.actionItems.some((existing) => existing.id === item.id)) {
        return current
      }
      return {
        ...current,
        actionItems: [...current.actionItems, { ...item, segmentId: null }],
      }
    })
    if (id) syncFromServer(id)
  }

  const getActionDraft = (item: ActionItem): ActionDraft =>
    actionDrafts[item.id] ?? {
      owner: item.owner ?? '',
      dueDate: toDateInputValue(item.dueDate),
    }

  const setActionDraft = (itemId: string, draft: ActionDraft) => {
    setActionDrafts((current) => ({ ...current, [itemId]: draft }))
  }

  const handleTitleSave = async () => {
    if (!meeting || titleSaving) return
    const nextTitle = titleDraft.trim()
    if (!nextTitle) {
      setTitleError('Title cannot be empty.')
      return
    }

    setTitleSaving(true)
    setTitleError(null)
    try {
      const data = await api<{ meeting: Meeting }>(`/meetings/${meeting.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: nextTitle }),
      })
      setMeeting((current) =>
        current ? { ...current, ...data.meeting, segments: current.segments, summary: current.summary, actionItems: current.actionItems } : data.meeting,
      )
      // If server returned full meeting, prefer it.
      setMeeting((current) => {
        if (!current) return data.meeting
        // Merge to preserve detail fields when PATCH returns a partial meeting.
        return { ...current, ...data.meeting }
      })
      setTitleEditing(false)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation_error') {
        setTitleError('Check the title and try again.')
      } else {
        setTitleError('Could not update title.')
      }
    } finally {
      setTitleSaving(false)
    }
  }

  const handleFinalize = async () => {
    if (!meeting || finalizing) return
    // Close the live socket before transitioning out of "recording".
    liveRef.current?.close()
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current)
      syncTimerRef.current = null
    }
    setFinalizing(true)
    setFinalizeError(null)
    try {
      await api<{ meeting: Meeting }>(`/meetings/${meeting.id}/finalize`, {
        method: 'POST',
      })
      const data = await api<{ meeting: Meeting }>(`/meetings/${meeting.id}`)
      setMeeting(data.meeting)
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'invalid_state' || err.status === 409)) {
        setFinalizeError('Meeting is not in a recording state.')
      } else {
        setFinalizeError('Could not finalize meeting.')
      }
    } finally {
      setFinalizing(false)
    }
  }

  const handleDelete = async () => {
    if (!meeting || deleting) return
    liveRef.current?.close()
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current)
      syncTimerRef.current = null
    }
    setDeleting(true)
    setDeleteError(null)
    try {
      await api<void>(`/meetings/${meeting.id}`, { method: 'DELETE' })
      navigate('/app')
    } catch {
      setDeleteError('Could not delete meeting.')
      setDeleting(false)
    }
  }

  const handleExport = async (format: ExportFormat) => {
    if (!meeting || exporting) return
    setExporting(format)
    setExportError(null)
    try {
      await exportMeetingFile(meeting.id, format)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setExportError('Meeting is still recording. Finalize it before exporting.')
      } else {
        setExportError('Could not export meeting.')
      }
    } finally {
      setExporting(null)
    }
  }

  const startSegmentEdit = (segment: Segment) => {
    setSegmentError(null)
    setEditingSegmentId(segment.id)
    setSegmentDrafts((current) => ({
      ...current,
      [segment.id]: {
        editedText: segment.editedText ?? segment.originalText,
        speaker: segment.speaker ?? '',
      },
    }))
  }

  const cancelSegmentEdit = () => {
    setEditingSegmentId(null)
    setSegmentError(null)
  }

  const saveSegment = async (segment: Segment) => {
    if (!meeting || segmentSavingId) return
    const draft = segmentDrafts[segment.id] ?? {
      editedText: segment.editedText ?? segment.originalText,
      speaker: segment.speaker ?? '',
    }

    setSegmentSavingId(segment.id)
    setSegmentError(null)
    try {
      const data = await api<{ segment: Segment }>(
        `/meetings/${meeting.id}/segments/${segment.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            editedText:
              draft.editedText === segment.originalText ? null : draft.editedText,
            speaker: draft.speaker.trim() === '' ? null : draft.speaker.trim(),
          }),
        },
      )

      setMeeting((current) => {
        if (!current) return current
        return {
          ...current,
          segments: current.segments.map((item) =>
            item.id === segment.id ? { ...item, ...data.segment } : item,
          ),
        }
      })
      setEditingSegmentId(null)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation_error') {
        setSegmentError('Check the segment fields and try again.')
      } else {
        setSegmentError('Could not save segment.')
      }
    } finally {
      setSegmentSavingId(null)
    }
  }

  const patchActionItem = async (
    item: ActionItem,
    body: Record<string, unknown>,
  ) => {
    if (!meeting || actionBusyId) return
    setActionBusyId(item.id)
    setActionError(null)
    try {
      const data = await api<{ actionItem: ActionItem }>(
        `/meetings/${meeting.id}/action-items/${item.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
      )
      setMeeting((current) => {
        if (!current) return current
        return {
          ...current,
          actionItems: current.actionItems.map((entry) =>
            entry.id === item.id ? { ...entry, ...data.actionItem } : entry,
          ),
        }
      })
      // Sync draft with the server response for owner/dueDate edits.
      setActionDraft(item.id, {
        owner: data.actionItem.owner ?? '',
        dueDate: toDateInputValue(data.actionItem.dueDate),
      })
    } catch (err) {
      if (err instanceof ApiError && (err.code === 'invalid_state' || err.status === 409)) {
        setActionError('Action item already decided.')
      } else if (err instanceof ApiError && err.code === 'validation_error') {
        setActionError('Check the action item fields and try again.')
      } else {
        setActionError('Could not update action item.')
      }
    } finally {
      setActionBusyId(null)
    }
  }

  const handleActionStatus = async (
    item: ActionItem,
    status: 'confirmed' | 'dismissed',
  ) => {
    await patchActionItem(item, { status })
  }

  const handleActionSaveDetails = async (item: ActionItem) => {
    const draft = getActionDraft(item)
    await patchActionItem(item, {
      owner: draft.owner.trim() === '' ? null : draft.owner.trim(),
      dueDate: draft.dueDate === '' ? null : draft.dueDate,
    })
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl py-10">
        <p className="text-sm text-muted">Loading</p>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-4xl py-16 text-center">
        <p className="text-sm text-muted">Meeting not found.</p>
        <Link to="/app" className={`mt-6 ${linkClass}`}>
          Back to meetings
        </Link>
      </div>
    )
  }

  if (error || !meeting) {
    return (
      <div className="mx-auto w-full max-w-4xl py-10">
        <p className="text-sm text-muted">{error ?? 'Could not load meeting.'}</p>
        <Link to="/app" className={`mt-6 ${linkClass}`}>
          Back to meetings
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl py-10">
      <Link to="/app" className={linkClass}>
        Back to meetings
      </Link>

      <div className="mt-8">
        <p className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent">
          Meeting
        </p>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            {titleEditing ? (
              <div className="max-w-2xl space-y-4">
                <Field label="Title" htmlFor="meeting-title-edit">
                  <input
                    id="meeting-title-edit"
                    name="title"
                    type="text"
                    value={titleDraft}
                    onChange={(event) => setTitleDraft(event.target.value)}
                  />
                </Field>
                {titleError && <Alert kind="error">{titleError}</Alert>}
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    onClick={() => void handleTitleSave()}
                    disabled={titleSaving}
                  >
                    {titleSaving ? 'Saving' : 'Save'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setTitleEditing(false)
                      setTitleError(null)
                      setTitleDraft(meeting.title)
                    }}
                    disabled={titleSaving}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-text">
                  {meeting.title}
                </h1>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setTitleDraft(meeting.title)
                    setTitleError(null)
                    setTitleEditing(true)
                  }}
                >
                  Edit title
                </Button>
              </div>
            )}

            <p className="mt-3 text-sm leading-relaxed text-muted">
              {meeting.sourceLang} &rarr; {meeting.targetLang}
              <span className="mx-2 text-muted/60">&middot;</span>
              {statusLabel(meeting.status)}
              <span className="mx-2 text-muted/60">&middot;</span>
              Started {formatDate(meeting.startedAt)}
              {meeting.endedAt ? (
                <>
                  <span className="mx-2 text-muted/60">&middot;</span>
                  Ended {formatDate(meeting.endedAt)}
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {meeting.status === 'recording' && (
            <Button
              type="button"
              onClick={() => void handleFinalize()}
              disabled={finalizing}
            >
              {finalizing ? 'Finalizing' : 'Finalize meeting'}
            </Button>
          )}

          {!deleteArmed ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                setDeleteError(null)
                setDeleteArmed(true)
              }}
              disabled={deleting}
            >
              Delete meeting
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="danger"
                onClick={() => void handleDelete()}
                disabled={deleting}
              >
                {deleting ? 'Deleting' : 'Confirm delete'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDeleteArmed(false)
                  setDeleteError(null)
                }}
                disabled={deleting}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>

        {(finalizeError || deleteError) && (
          <div className="mt-4 space-y-3">
            {finalizeError && <Alert kind="error">{finalizeError}</Alert>}
            {deleteError && <Alert kind="error">{deleteError}</Alert>}
          </div>
        )}
      </div>

      {meeting.status === 'recording' && (
        <div className="mt-8 space-y-6">
          <div className="bg-surface px-4 py-3">
            <p className="text-sm leading-relaxed text-muted">
              This meeting is still recording. Finalize it to generate a summary.
            </p>
          </div>
          {liveError && <Alert kind="error">{liveError}</Alert>}
          {accessToken ? (
            <LiveSession
              ref={liveRef}
              meetingId={meeting.id}
              accessToken={accessToken}
              initialSeq={initialSeq}
              startedAt={meeting.startedAt}
              onFinal={handleLiveFinal}
              onAction={handleLiveAction}
              onError={setLiveError}
            />
          ) : null}
        </div>
      )}

      <section className="mt-10" aria-labelledby="export-heading">
        <p
          id="export-heading"
          className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent"
        >
          Export
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            disabled={meeting.status === 'recording' || exporting !== null}
            onClick={() => void handleExport('markdown')}
          >
            {exporting === 'markdown' ? 'Exporting' : 'Markdown'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={meeting.status === 'recording' || exporting !== null}
            onClick={() => void handleExport('json')}
          >
            {exporting === 'json' ? 'Exporting' : 'JSON'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={meeting.status === 'recording' || exporting !== null}
            onClick={() => void handleExport('srt')}
          >
            {exporting === 'srt' ? 'Exporting' : 'SRT'}
          </Button>
        </div>
        {exportError && (
          <div className="mt-4">
            <Alert kind="error">{exportError}</Alert>
          </div>
        )}
      </section>

      {meeting.summary ? (
        <section className="mt-10" aria-labelledby="summary-heading">
          <p
            id="summary-heading"
            className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent"
          >
            Summary
          </p>
          <div className="mt-4 bg-surface p-6">
            <p className="text-base leading-relaxed text-text">{meeting.summary.tldr}</p>

            {meeting.summary.keyPoints.length > 0 && (
              <div className="mt-6">
                <p className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Key points
                </p>
                <ul className="mt-3 space-y-2">
                  {meeting.summary.keyPoints.map((point, index) => (
                    <li
                      key={`${index}-${point}`}
                      className="flex gap-3 text-sm leading-relaxed text-text"
                    >
                      <span className="shrink-0 text-muted">—</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {meeting.summary.keywords.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {meeting.summary.keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="bg-card px-2 py-1 font-body text-[0.7rem] font-medium uppercase tracking-[0.12em] text-muted"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : meeting.status === 'completed' ? (
        <section className="mt-10" aria-labelledby="summary-heading">
          <p
            id="summary-heading"
            className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent"
          >
            Summary
          </p>
          <p className="mt-4 text-sm text-muted">No summary available.</p>
        </section>
      ) : null}

      {meeting.actionItems.length > 0 && (
        <section className="mt-10" aria-labelledby="action-items-heading">
          <p
            id="action-items-heading"
            className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent"
          >
            Action Items
          </p>
          {actionError && (
            <div className="mt-4">
              <Alert kind="error">{actionError}</Alert>
            </div>
          )}
          <div className="mt-4 flex flex-col gap-2">
            {meeting.actionItems.map((item) => {
              const draft = getActionDraft(item)
              const busy = actionBusyId === item.id

              return (
                <div key={item.id} className="bg-surface p-4">
                  <p
                    className={`text-sm leading-relaxed ${
                      item.status === 'dismissed'
                        ? 'text-muted line-through'
                        : 'text-text'
                    }`}
                  >
                    {item.text}
                  </p>
                  <p className={`mt-2 text-xs leading-relaxed ${actionStatusClass(item.status)}`}>
                    {[
                      item.owner ? `Owner: ${item.owner}` : null,
                      item.dueDate ? `Due ${formatDate(item.dueDate)}` : null,
                      `${Math.round(item.confidence * 100)}%`,
                      item.status,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>

                  <div className="mt-4 grid gap-4 max-[900px]:grid-cols-1 grid-cols-2">
                    <Field label="Owner" htmlFor={`action-owner-${item.id}`}>
                      <input
                        id={`action-owner-${item.id}`}
                        type="text"
                        value={draft.owner}
                        onChange={(event) =>
                          setActionDraft(item.id, { ...draft, owner: event.target.value })
                        }
                        placeholder="Unassigned"
                      />
                    </Field>
                    <Field label="Due date" htmlFor={`action-due-${item.id}`}>
                      <input
                        id={`action-due-${item.id}`}
                        type="date"
                        value={draft.dueDate}
                        onChange={(event) =>
                          setActionDraft(item.id, { ...draft, dueDate: event.target.value })
                        }
                      />
                    </Field>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void handleActionSaveDetails(item)}
                    >
                      {busy ? 'Saving' : 'Save'}
                    </Button>
                    {item.status === 'suggested' && (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => void handleActionStatus(item, 'confirmed')}
                        >
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => void handleActionStatus(item, 'dismissed')}
                        >
                          Dismiss
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="mt-10" aria-labelledby="transcript-heading">
        <p
          id="transcript-heading"
          className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent"
        >
          Transcript
        </p>
        {segmentError && (
          <div className="mt-4">
            <Alert kind="error">{segmentError}</Alert>
          </div>
        )}

        {meeting.segments.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No transcript segments yet.</p>
        ) : (
          <div className="mt-4 flex flex-col gap-2">
            {meeting.segments.map((segment) => {
              const displayText = segment.editedText ?? segment.originalText
              const showTranslation =
                segment.translatedText !== null &&
                segment.translatedText !== displayText
              const isEditing = editingSegmentId === segment.id
              const draft = segmentDrafts[segment.id] ?? {
                editedText: displayText,
                speaker: segment.speaker ?? '',
              }
              const saving = segmentSavingId === segment.id

              return (
                <div key={segment.id} className="bg-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="font-body text-[0.75rem] tabular-nums text-muted">
                        [{formatMs(segment.startMs)}]
                      </span>
                      {segment.speaker ? (
                        <span className="text-sm font-semibold text-text">
                          {segment.speaker}
                        </span>
                      ) : null}
                    </div>
                    {!isEditing && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => startSegmentEdit(segment)}
                        className="px-4 py-2"
                      >
                        Edit
                      </Button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-4 space-y-4">
                      <Field label="Speaker" htmlFor={`segment-speaker-${segment.id}`}>
                        <input
                          id={`segment-speaker-${segment.id}`}
                          type="text"
                          value={draft.speaker}
                          onChange={(event) =>
                            setSegmentDrafts((current) => ({
                              ...current,
                              [segment.id]: {
                                ...draft,
                                speaker: event.target.value,
                              },
                            }))
                          }
                          placeholder="Speaker (optional)"
                        />
                      </Field>

                      <div>
                        <label
                          htmlFor={`segment-text-${segment.id}`}
                          className="block font-body text-[0.7rem] font-medium uppercase tracking-[0.16em] text-accent"
                        >
                          Text
                        </label>
                        <div className="mt-2">
                          <textarea
                            id={`segment-text-${segment.id}`}
                            rows={4}
                            value={draft.editedText}
                            onChange={(event) =>
                              setSegmentDrafts((current) => ({
                                ...current,
                                [segment.id]: {
                                  ...draft,
                                  editedText: event.target.value,
                                },
                              }))
                            }
                            className={`w-full bg-bg px-4 py-3 font-body text-sm text-text outline-none transition-colors duration-200 ${ease} placeholder:text-muted/60 focus:bg-card focus:ring-1 focus:ring-accent`}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <Button
                          type="button"
                          disabled={saving}
                          onClick={() => void saveSegment(segment)}
                        >
                          {saving ? 'Saving' : 'Save'}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={saving}
                          onClick={cancelSegmentEdit}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="mt-2 text-sm leading-relaxed text-text">
                        {displayText}
                      </p>
                      {showTranslation ? (
                        <p className="mt-2 text-[0.9rem] italic leading-relaxed text-muted">
                          {segment.translatedText}
                        </p>
                      ) : null}
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default MeetingDetail
