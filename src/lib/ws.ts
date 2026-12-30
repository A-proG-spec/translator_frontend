const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:4000'
).replace(/\/+$/, '')

export interface LiveSegment {
  seq: number
  startMs: number
  endMs: number
  speaker: string | null
  originalText: string
  translatedText: string | null
}

export interface LiveActionItem {
  id: string
  text: string
  owner: string | null
  dueDate: string | null
  confidence: number
  status: 'suggested' | 'confirmed' | 'dismissed'
}

export type ServerMessage =
  | { type: 'ready'; meetingId: string }
  | { type: 'partial'; text: string }
  | { type: 'final'; segment: LiveSegment }
  | { type: 'action'; actionItem: LiveActionItem }
  | { type: 'error'; message: string }
  | { type: 'pong' }

export function openMeetingSocket(
  accessToken: string,
  meetingId: string,
): { socket: WebSocket; close: () => void } {
  const wsBaseUrl = API_BASE_URL.replace(/^http/, 'ws')
  const url = `${wsBaseUrl}/ws?token=${encodeURIComponent(accessToken)}&meetingId=${encodeURIComponent(meetingId)}`
  const socket = new WebSocket(url)

  return {
    socket,
    close: () => {
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        try {
          socket.close(1000, 'client closed')
        } catch {
          // Socket may already be closing.
        }
      }
    },
  }
}
