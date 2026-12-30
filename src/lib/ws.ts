import { WS_BASE_URL } from './constants'
import type { ActionItem, Segment } from '../types/meeting'

/** Wire shape of a `final` frame (no id — backend sends only these fields). */
export type LiveSegment = Pick<
  Segment,
  'seq' | 'startMs' | 'endMs' | 'speaker' | 'originalText' | 'translatedText'
>

/** Wire shape of an `action` frame. */
export type LiveActionItem = Pick<
  ActionItem,
  'id' | 'text' | 'owner' | 'dueDate' | 'confidence' | 'status'
>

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
  const url = `${WS_BASE_URL}/ws?token=${encodeURIComponent(accessToken)}&meetingId=${encodeURIComponent(meetingId)}`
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