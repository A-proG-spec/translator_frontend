export interface User {
  id: string
  email: string
  tokenVersion?: number
}

export interface LoginResponse {
  accessToken: string
  user: User
}

export interface MeResponse {
  user: User
}

export interface MessageResponse {
  message: string
}

export interface RegisterInput {
  email: string
  password: string
}