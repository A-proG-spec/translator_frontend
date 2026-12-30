import { api, apiPost } from '../http'
import type {
  LoginResponse,
  MeResponse,
  MessageResponse,
  RegisterInput,
} from '../../types/auth'

export function register(input: RegisterInput): Promise<MessageResponse> {
  return apiPost<MessageResponse>('/auth/register', input)
}

export function verifyOtp(email: string, code: string): Promise<MessageResponse> {
  return apiPost<MessageResponse>('/auth/verify-otp', { email, code })
}

export function resendOtp(email: string): Promise<MessageResponse> {
  return apiPost<MessageResponse>('/auth/resend-otp', { email })
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return apiPost<LoginResponse>('/auth/login', { email, password })
}

export function logout(): Promise<void> {
  return api<void>('/auth/logout', { method: 'POST' })
}

export function me(): Promise<MeResponse> {
  return api<MeResponse>('/auth/me')
}

export function forgotPassword(email: string): Promise<MessageResponse> {
  return apiPost<MessageResponse>('/auth/forgot-password', { email })
}

export function resetPassword(
  token: string,
  password: string,
): Promise<MessageResponse> {
  return apiPost<MessageResponse>('/auth/reset-password', { token, password })
}