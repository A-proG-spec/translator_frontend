import { useState } from 'react'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { ease } from '../../lib/constants'
import { updateSegment } from '../../lib/api'
import { mapMeetingApiError } from '../../lib/error'
import type { Segment } from '../../types/meeting'

interface SegmentEditorProps {
  meetingId: string
  segment: Segment
  onSaved: (segment: Segment) => void
  onCancel: () => void
}

export function SegmentEditor({
  meetingId,
  segment,
  onSaved,
  onCancel,
}: SegmentEditorProps) {
  const [editedText, setEditedText] = useState(
    segment.editedText ?? segment.originalText,
  )
  const [speaker, setSpeaker] = useState(segment.speaker ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      const data = await updateSegment(meetingId, segment.id, {
        editedText:
          editedText === segment.originalText ? null : editedText,
        speaker: speaker.trim() === '' ? null : speaker.trim(),
      })
      onSaved(data.segment)
    } catch (err) {
      setError(mapMeetingApiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-4 space-y-4">
      {error && <Alert kind="error">{error}</Alert>}

      <Field label="Speaker" htmlFor={`segment-speaker-${segment.id}`}>
        <input
          id={`segment-speaker-${segment.id}`}
          type="text"
          value={speaker}
          onChange={(event) => setSpeaker(event.target.value)}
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
            value={editedText}
            onChange={(event) => setEditedText(event.target.value)}
            className={`w-full bg-bg px-4 py-3 font-body text-sm text-text outline-none transition-colors duration-200 ${ease} placeholder:text-muted/60 focus:bg-card focus:ring-1 focus:ring-accent`}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={saving} onClick={() => void save()}>
          {saving ? 'Saving' : 'Save'}
        </Button>
        <Button type="button" variant="ghost" disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

export default SegmentEditor