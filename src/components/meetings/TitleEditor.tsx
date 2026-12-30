import { useState } from 'react'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Alert } from '../ui/Alert'
import { updateMeetingTitle } from '../../lib/api'
import { mapMeetingApiError } from '../../lib/error'
import type { Meeting } from '../../types/meeting'

interface TitleEditorProps {
  meeting: Meeting
  onUpdated: (meeting: Meeting) => void
}

export function TitleEditor({ meeting, onUpdated }: TitleEditorProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(meeting.title)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const start = () => {
    setDraft(meeting.title)
    setError(null)
    setEditing(true)
  }

  const cancel = () => {
    setEditing(false)
    setError(null)
  }

  const save = async () => {
    if (saving) return
    const nextTitle = draft.trim()
    if (!nextTitle) {
      setError('Title cannot be empty.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const data = await updateMeetingTitle(meeting.id, nextTitle)
      onUpdated(data.meeting)
      setEditing(false)
    } catch (err) {
      setError(mapMeetingApiError(err))
    } finally {
      setSaving(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-text">
          {meeting.title}
        </h1>
        <Button type="button" variant="ghost" onClick={start}>
          Edit title
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl space-y-4">
      <Field label="Title" htmlFor="meeting-title-edit">
        <input
          id="meeting-title-edit"
          name="title"
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </Field>
      {error && <Alert kind="error">{error}</Alert>}
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving' : 'Save'}
        </Button>
        <Button type="button" variant="ghost" onClick={cancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

export default TitleEditor