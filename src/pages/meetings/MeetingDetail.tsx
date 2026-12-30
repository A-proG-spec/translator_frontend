import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { SectionLabel } from '../../components/ui/SectionLabel'
import ActionItemsSection from '../../components/meetings/ActionItemsSection'
import ExportSection from '../../components/meetings/ExportSection'
import LiveSession, { type LiveSessionHandle } from '../../components/meetings/LiveSession'
import SummarySection from '../../components/meetings/SummarySection'
import TitleEditor from '../../components/meetings/TitleEditor'
import TranscriptSection from '../../components/meetings/TranscriptSection'
import { useApi } from '../../hooks/useApi'
import { useAuth } from '../../hooks/useAuth'
import { deleteMeeting, finalizeMeeting, getMeeting } from '../../lib/api/meeting'
import { mapMeetingApiError } from '../../lib/error'
import { formatDate } from '../../lib/format'
import type { ActionItem, Meeting, Segment } from '../../types/meeting'
import type { LiveActionItem, LiveSegment } from '../../lib/ws'
import { linkClass } from '../../lib/constants'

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

function MeetingDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { accessToken } = useAuth()
  const liveRef = useRef<LiveSessionHandle | null>(null)

  const { data, loading, error, refetch } = useApi(
    () => (id ? getMeeting(id) : Promise.reject(new Error('missing id'))),
    [id],
  )

  const [localMeeting, setLocalMeeting] = useState<Meeting | null>(null)
  const meeting = localMeeting ?? data?.meeting ?? null

  const [finalizing, setFinalizing] = useState(false)
  const [finalizeError, setFinalizeError] = useState<string | null>(null)

  const [deleteArmed, setDeleteArmed] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [liveError, setLiveError] = useState<string | null>(null)

  const initialSeq = meeting
    ? meeting.segments.reduce((max, seg) => Math.max(max, seg.seq), 0)
    : 0

  const updateMeeting = (updater: (current: Meeting) => Meeting) => {
    setLocalMeeting((current) => {
      const base = current ?? data?.meeting
      if (!base) return current
      return updater(base)
    })
  }

  const handleMeetingUpdated = (updated: Meeting) => {
    // Merge the returned meeting into the local state while preserving
    // any live-appended segments that the server response may not include yet.
    updateMeeting((current) => ({
      ...current,
      ...updated,
      segments: current.segments.length > 0 ? current.segments : updated.segments,
      actionItems: current.actionItems.length > 0 ? current.actionItems : updated.actionItems,
    }))
  }

  const handleFinalize = async () => {
    if (!meeting || finalizing) return
    liveRef.current?.close()
    setFinalizing(true)
    setFinalizeError(null)
    try {
      await finalizeMeeting(meeting.id)
      const fresh = await getMeeting(meeting.id)
      setLocalMeeting(fresh.meeting)
    } catch (err) {
      setFinalizeError(mapMeetingApiError(err))
    } finally {
      setFinalizing(false)
    }
  }

  const handleDelete = async () => {
    if (!meeting || deleting) return
    liveRef.current?.close()
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteMeeting(meeting.id)
      navigate('/app')
    } catch (err) {
      setDeleteError(mapMeetingApiError(err))
      setDeleting(false)
    }
  }

  const handleLiveFinal = (segment: LiveSegment) => {
    updateMeeting((current) => {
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
  }

  const handleLiveAction = (item: LiveActionItem) => {
    updateMeeting((current) => {
      if (current.actionItems.some((existing) => existing.id === item.id)) {
        return current
      }
      const appended: ActionItem = { ...item, segmentId: null }
      return {
        ...current,
        actionItems: [...current.actionItems, appended],
      }
    })
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl py-10">
        <p className="text-sm text-muted">Loading</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-4xl py-10 space-y-4">
        <Alert kind="error">{error}</Alert>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="ghost" onClick={refetch}>
            Retry
          </Button>
          <Link to="/app" className={linkClass}>
            Back to meetings
          </Link>
        </div>
      </div>
    )
  }

  if (!meeting) {
    return (
      <div className="mx-auto w-full max-w-4xl py-16 text-center">
        <p className="text-sm text-muted">Meeting not found.</p>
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
        <SectionLabel>Meeting</SectionLabel>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <TitleEditor meeting={meeting} onUpdated={handleMeetingUpdated} />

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

      <ExportSection
        meetingId={meeting.id}
        disabled={meeting.status === 'recording'}
      />

      <SummarySection meeting={meeting} />

      <ActionItemsSection
        meetingId={meeting.id}
        items={meeting.actionItems}
        onUpdated={(updated) =>
          updateMeeting((current) => ({
            ...current,
            actionItems: current.actionItems.map((item) =>
              item.id === updated.id ? updated : item,
            ),
          }))
        }
      />

      <TranscriptSection
        meetingId={meeting.id}
        segments={meeting.segments}
        onSegmentUpdated={(updated) =>
          updateMeeting((current) => ({
            ...current,
            segments: current.segments.map((seg) =>
              seg.id === updated.id ? updated : seg,
            ),
          }))
        }
      />
    </div>
  )
}

export default MeetingDetail