import { api, apiPatch, apiPost } from '../http'
import type {
  ActionItem,
  CreateMeetingInput,
  Meeting,
  MeetingListResponse,
  Segment,
  UpdateActionItemInput,
  UpdateSegmentInput,
} from '../../types/meeting'

export function listMeetings(
  limit: number,
  offset: number,
): Promise<MeetingListResponse> {
  return api<MeetingListResponse>(`/meetings?limit=${limit}&offset=${offset}`)
}

export function createMeeting(
  input: CreateMeetingInput,
): Promise<{ meeting: Meeting }> {
  return apiPost<{ meeting: Meeting }>('/meetings', input)
}

export function getMeeting(id: string): Promise<{ meeting: Meeting }> {
  return api<{ meeting: Meeting }>(`/meetings/${encodeURIComponent(id)}`)
}

export function updateMeetingTitle(
  id: string,
  title: string,
): Promise<{ meeting: Meeting }> {
  return apiPatch<{ meeting: Meeting }>(
    `/meetings/${encodeURIComponent(id)}`,
    { title },
  )
}

export function deleteMeeting(id: string): Promise<void> {
  return api<void>(`/meetings/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function finalizeMeeting(id: string): Promise<{ meeting: Meeting }> {
  return apiPost<{ meeting: Meeting }>(
    `/meetings/${encodeURIComponent(id)}/finalize`,
    {},
  )
}

export function updateSegment(
  meetingId: string,
  segmentId: string,
  patch: UpdateSegmentInput,
): Promise<{ segment: Segment }> {
  return apiPatch<{ segment: Segment }>(
    `/meetings/${encodeURIComponent(meetingId)}/segments/${encodeURIComponent(segmentId)}`,
    patch,
  )
}

export function updateActionItem(
  meetingId: string,
  actionItemId: string,
  patch: UpdateActionItemInput,
): Promise<{ actionItem: ActionItem }> {
  return apiPatch<{ actionItem: ActionItem }>(
    `/meetings/${encodeURIComponent(meetingId)}/action-items/${encodeURIComponent(actionItemId)}`,
    patch,
  )
}