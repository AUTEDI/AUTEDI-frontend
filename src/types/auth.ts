export type LoginCredentials = {
  email: string
  password: string
}

export type AuthUser = {
  userId: number
  email: string
  name: string
  role: string
  academyId: number
  academyName: string
  subscriptionStatus: string
}

export type AuthSession = {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export type LoginResponse = {
  isSuccess: boolean
  code: string
  message: string
  result: AuthSession | null
  error: unknown
}

export type LogoutResponse = {
  isSuccess: boolean
  message: string
}

export type InvitationInfo = { email: string; name: string; academyName: string }
export type SignupCredentials = { token: string; email: string; name: string; password: string }
export type SignupResult = { userId: number; email: string; name: string; role: 'TEACHER' }
