import { useState } from 'react'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { SectionLabel } from '../ui/SectionLabel'
import { updateActionItem } from '../../lib/api'
import { mapMeetingApiError } from '../../lib/error'
import { formatDate } from '../../lib/format'
import type { ActionItem } from '../../types/meeting'

interface ActionItemsSectionProps {
  meetingId: string
  items: ActionItem[]
  onUpdated: (item: ActionItem) => void
}

interface Draft {
  owner: string
  dueDate: string
}

function toDateInputValue(value: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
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

export function ActionItemsSection({
  meetingId,
  items,
  onUpdated,
}: ActionItemsSectionProps) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (items.length === 0) return null

  const getDraft = (item: ActionItem): Draft =>
    drafts[item.id] ?? {
      owner: item.owner ?? '',
      dueDate: toDateInputValue(item.dueDate),
    }

  const setDraft = (itemId: string, draft: Draft) => {
    setDrafts((current) => ({ ...current, [itemId]: draft }))
  }

  const patch = async (item: ActionItem, body: Record<string, unknown>) => {
    if (busyId) return
    setBusyId(item.id)
    setError(null)
    try {
      const data = await updateActionItem(meetingId, item.id, body)
      onUpdated(data.actionItem)
      setDraft(item.id, {
        owner: data.actionItem.owner ?? '',
        dueDate: toDateInputValue(data.actionItem.dueDate),
      })
    } catch (err) {
      setError(mapMeetingApiError(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="mt-10" aria-labelledby="action-items-heading">
      <SectionLabel id="action-items-heading">Action Items</SectionLabel>
      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}
      <div className="mt-4 flex flex-col gap-2">
        {items.map((item) => {
          const draft = getDraft(item)
          const busy = busyId === item.id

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
                      setDraft(item.id, { ...draft, owner: event.target.value })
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
                      setDraft(item.id, { ...draft, dueDate: event.target.value })
                    }
                  />
                </Field>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    void patch(item, {
                      owner: draft.owner.trim() === '' ? null : draft.owner.trim(),
                      dueDate: draft.dueDate === '' ? null : draft.dueDate,
                    })
                  }
                >
                  {busy ? 'Saving' : 'Save'}
                </Button>
                {item.status === 'suggested' && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void patch(item, { status: 'confirmed' })}
                    >
                      Confirm
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void patch(item, { status: 'dismissed' })}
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
  )
}

export default ActionItemsSection