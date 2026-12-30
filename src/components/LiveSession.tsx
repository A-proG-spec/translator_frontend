import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { Alert, Button, Field } from './form'
import {
  openMeetingSocket,
  type LiveActionItem,
  type LiveSegment,
  type ServerMessage,
} from '../lib/ws'

const PING_INTERVAL_MS = 25_000
const RECONNECT_DELAY_MS = 2_000

type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'

export interface LiveSessionHandle {
  close: () => void
}

interface LiveSessionProps {
  meetingId: string
  accessToken: string
  onFinal: (segment: LiveSegment) => void
  onAction: (actionItem: LiveActionItem) => void
  onError: (message: string) => void
  initialSeq?: number
  startedAt?: string
}

const LiveSession = forwardRef<LiveSessionHandle, LiveSessionProps>(
  function LiveSession(
    {
      meetingId,
      accessToken,
      onFinal,
      onAction,
      onError,
      initialSeq = 0,
      startedAt,
    },
    ref,
  ) {
    const [status, setStatus] = useState<ConnectionStatus>('connecting')
    const [text, setText] = useState('')
    const [alert, setAlert] = useState<string | null>(null)

    const socketRef = useRef<WebSocket | null>(null)
    const closeSocketRef = useRef<(() => void) | null>(null)
    const pingTimerRef = useRef<number | null>(null)
    const reconnectTimerRef = useRef<number | null>(null)
    const nextSeqRef = useRef(initialSeq + 1)
    const userClosedRef = useRef(false)

    // Keep callbacks/metadata current without restarting the socket on every render.
    const callbacksRef = useRef({ onFinal, onAction, onError })
    callbacksRef.current = { onFinal, onAction, onError }
    const metaRef = useRef({ startedAt })
    metaRef.current = { startedAt }
    nextSeqRef.current = Math.max(nextSeqRef.current, initialSeq + 1)

    const clearTimers = useCallback(() => {
      if (pingTimerRef.current !== null) {
        window.clearInterval(pingTimerRef.current)
        pingTimerRef.current = null
      }
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current)
        reconnectTimerRef.current = null
      }
    }, [])

    const closeConnection = useCallback(() => {
      userClosedRef.current = true
      clearTimers()
      closeSocketRef.current?.()
      socketRef.current = null
      setStatus('disconnected')
    }, [clearTimers])

    useImperativeHandle(ref, () => ({ close: closeConnection }), [closeConnection])

    useEffect(() => {
      let disposed = false
      let reconnectAttempted = false
      userClosedRef.current = false

      const connect = () => {
        if (disposed || userClosedRef.current) return

        const { socket, close } = openMeetingSocket(accessToken, meetingId)
        socketRef.current = socket
        closeSocketRef.current = close

        socket.onopen = () => {
          if (disposed) return
          reconnectAttempted = false
          setStatus('connected')
          if (pingTimerRef.current !== null) {
            window.clearInterval(pingTimerRef.current)
          }
          pingTimerRef.current = window.setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ type: 'ping' }))
            }
          }, PING_INTERVAL_MS)
        }

        socket.onmessage = (event) => {
          if (disposed) return
          let message: ServerMessage
          try {
            message = JSON.parse(String(event.data)) as ServerMessage
          } catch {
            return
          }

          switch (message.type) {
            case 'ready':
              setStatus('connected')
              break
            case 'final':
              nextSeqRef.current = Math.max(
                nextSeqRef.current,
                message.segment.seq + 1,
              )
              callbacksRef.current.onFinal(message.segment)
              break
            case 'action':
              callbacksRef.current.onAction(message.actionItem)
              break
            case 'error':
              setAlert(message.message)
              callbacksRef.current.onError(message.message)
              break
            case 'partial':
            case 'pong':
              break
          }
        }

        socket.onclose = (event) => {
          if (disposed || socketRef.current !== socket) return
          clearTimers()
          socketRef.current = null
          closeSocketRef.current = null

          if (userClosedRef.current) {
            setStatus('disconnected')
            return
          }

          if (event.code === 4401 || event.code === 4404) {
            setStatus('disconnected')
            const message =
              event.code === 4401
                ? 'Session closed: authentication failed.'
                : 'Session closed: meeting not found.'
            setAlert(message)
            callbacksRef.current.onError(message)
            return
          }

          if (!reconnectAttempted) {
            reconnectAttempted = true
            setStatus('reconnecting')
            reconnectTimerRef.current = window.setTimeout(() => {
              reconnectTimerRef.current = null
              connect()
            }, RECONNECT_DELAY_MS)
            return
          }

          setStatus('disconnected')
        }
      }

      connect()

      return () => {
        disposed = true
        userClosedRef.current = true
        clearTimers()
        closeSocketRef.current?.()
        socketRef.current = null
        closeSocketRef.current = null
      }
    }, [meetingId, accessToken, clearTimers])

    const canSend =
      status === 'connected' &&
      socketRef.current?.readyState === WebSocket.OPEN &&
      text.trim().length > 0

    const handleSendFinal = (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault()
      const trimmed = text.trim()
      const socket = socketRef.current
      if (!trimmed || !socket || socket.readyState !== WebSocket.OPEN) return

      const now = Date.now()
      const startedAtMs = metaRef.current.startedAt
        ? Date.parse(metaRef.current.startedAt)
        : Number.NaN
      const elapsed = Number.isNaN(startedAtMs)
        ? 0
        : Math.max(0, now - startedAtMs)
      const seq = nextSeqRef.current
      nextSeqRef.current = seq + 1

      socket.send(
        JSON.stringify({
          type: 'final',
          seq,
          startMs: elapsed,
          endMs: elapsed,
          text: trimmed,
        }),
      )
      setText('')
      setAlert(null)
    }

    const handleSendPartial = () => {
      const trimmed = text.trim()
      const socket = socketRef.current
      if (!trimmed || !socket || socket.readyState !== WebSocket.OPEN) return
      socket.send(JSON.stringify({ type: 'partial', text: trimmed }))
    }

    return (
      <section className="mt-10" aria-labelledby="live-session-heading">
        <p
          id="live-session-heading"
          className="font-body text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-accent"
        >
          Live Session
        </p>
        <div className="mt-4 bg-surface p-6">
          <p className="text-sm text-muted">{status}</p>
          {alert && (
            <div className="mt-4">
              <Alert kind="error">{alert}</Alert>
            </div>
          )}

          <form onSubmit={handleSendFinal} className="mt-6 space-y-4">
            <Field label="Transcript line" htmlFor="live-text">
              <input
                id="live-text"
                name="text"
                type="text"
                placeholder="Type a sentence to send"
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={!canSend}>
                Send final
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={!canSend}
                onClick={handleSendPartial}
              >
                Send partial
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={status === 'disconnected'}
                onClick={closeConnection}
              >
                Disconnect
              </Button>
            </div>
          </form>

          {/* Binary webm/opus audio chunks are only relevant when the backend
              uses GroqWhisperTranscriber (GROQ_API_KEY set). With the default
              passthrough transcriber, the JSON "Send final" path above is the
              primary way to submit transcript lines. */}
        </div>
      </section>
    )
  },
)

export default LiveSession
