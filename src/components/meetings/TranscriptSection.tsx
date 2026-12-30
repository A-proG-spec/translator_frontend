import { useState } from 'react'
import { Button } from '../ui/Button'
import { SectionLabel } from '../ui/SectionLabel'
import SegmentEditor from './SegmentEditor'
import { formatMs } from '../../lib/format'
import type { Segment } from '../../types/meeting'

interface TranscriptSectionProps {
  meetingId: string
  segments: Segment[]
  onSegmentUpdated: (segment: Segment) => void
}

export function TranscriptSection({
  meetingId,
  segments,
  onSegmentUpdated,
}: TranscriptSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null)

  return (
    <section className="mt-10" aria-labelledby="transcript-heading">
      <SectionLabel id="transcript-heading">Transcript</SectionLabel>

      {segments.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No transcript segments yet.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          {segments.map((segment) => {
            const displayText = segment.editedText ?? segment.originalText
            const showTranslation =
              segment.translatedText !== null &&
              segment.translatedText !== displayText
            const isEditing = editingId === segment.id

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
                      onClick={() => setEditingId(segment.id)}
                      className="px-4 py-2"
                    >
                      Edit
                    </Button>
                  )}
                </div>

                {isEditing ? (
                  <SegmentEditor
                    meetingId={meetingId}
                    segment={segment}
                    onSaved={(updated) => {
                      onSegmentUpdated(updated)
                      setEditingId(null)
                    }}
                    onCancel={() => setEditingId(null)}
                  />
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
  )
}

export default TranscriptSection