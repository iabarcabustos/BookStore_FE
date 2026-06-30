export interface AuthUser {
  userId: string
  email: string
  displayName: string
  roles: string[]
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  displayName: string
  email: string
  password: string
}

export interface RefreshTokenRequest {
  userId: string
  refreshToken: string
}

export interface AssignRoleRequest {
  userId: string
  role: string
}

export interface AuthTokenResponse {
  accessToken: string
  refreshToken: string
  expiresAt: string
}
