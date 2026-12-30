import { ApiError } from './http'

/**
 * Map an ApiError (or anything thrown) to a user-facing message.
 * Generic fallback is "Something went wrong."
 */
export function mapApiError(err: unknown, fallback = 'Something went wrong.'): string {
  if (!(err instanceof ApiError)) return fallback

  switch (err.code) {
    case 'invalid_credentials':
      return 'Email or password is incorrect.'
    case 'email_not_verified':
      return 'Verify your email before signing in.'
    case 'too_many_attempts':
      return 'Too many attempts. Try again later.'
    case 'invalid_code':
      return 'Invalid or expired code.'
    case 'invalid_token':
      return 'This reset link is invalid or has expired.'
    case 'invalid_refresh':
      return 'Your session has expired. Please sign in again.'
    case 'unauthorized':
      return 'You are not authorized to do that.'
    case 'forbidden':
      return 'You do not have permission to do that.'
    case 'not_found':
      return 'That item could not be found.'
    case 'validation_error':
      return 'Check the fields and try again.'
    case 'invalid_state':
      return 'That action is not allowed in the current state.'
    case 'conflict':
      return 'That conflicts with an existing item.'
    case 'request_failed':
    case 'internal_error':
    default:
      return fallback
  }
}

/** Meeting-specific overrides for error codes where the generic text is vague. */
export function mapMeetingApiError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'invalid_state' || err.status === 409) {
      return 'That action is not allowed in the current state.'
    }
    if (err.code === 'validation_error') {
      return 'Check the fields and try again.'
    }
    if (err.status === 404) {
      return 'Meeting not found.'
    }
  }
  return mapApiError(err)
}