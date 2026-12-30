// Transport core (still used by AuthContext and pages for error handling)
export {
  ApiError,
  tokenStore,
  TOKEN_CHANGE_EVENT,
  api,
  apiPost,
  apiPatch,
} from './http'

// Domain clients
export * as authApi from './api/auth'
export * as meetingsApi from './api/meeting'
export * as searchApi from './api/search'
export * as exportApi from './api/export'

// Convenience direct re-exports of the most-used functions
export {
  login,
  logout,
  me,
  register,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
} from './api/auth'

export {
  listMeetings,
  createMeeting,
  getMeeting,
  updateMeetingTitle,
  deleteMeeting,
  finalizeMeeting,
  updateSegment,
  updateActionItem,
} from './api/meeting'

export { searchSegments } from './api/search'

export { exportMeetingFile } from './api/export'
export type { ExportFormat } from './api/export'