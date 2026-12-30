export type MeetingStatus = 'recording' | 'finalizing' | 'completed'
export type ActionItemStatus = 'suggested' | 'confirmed' | 'dismissed'

export interface Segment {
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

export interface Summary {
  tldr: string
  keyPoints: string[]
  keywords: string[]
  generatedAt: string
}

export interface ActionItem {
  id: string
  text: string
  owner: string | null
  dueDate: string | null
  confidence: number
  status: ActionItemStatus
  segmentId: string | null
}

export interface Meeting {
  id: string
  title: string
  sourceLang: string
  targetLang: string
  status: MeetingStatus
  startedAt: string
  endedAt: string | null
  segments: Segment[]
  summary: Summary | null
  actionItems: ActionItem[]
}

export interface MeetingListItem {
  id: string
  title: string
  sourceLang: string
  targetLang: string
  status: MeetingStatus
  startedAt: string
  endedAt: string | null
}

export interface MeetingListResponse {
  items: MeetingListItem[]
  total: number
  limit: number
  offset: number
}

export interface CreateMeetingInput {
  title: string
  sourceLang: string
  targetLang: string
}

export interface UpdateSegmentInput {
  editedText?: string | null
  speaker?: string | null
}

export interface UpdateActionItemInput {
  status?: 'confirmed' | 'dismissed'
  owner?: string | null
  dueDate?: string | null
}