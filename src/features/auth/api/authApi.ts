import { apiClient } from '../../../shared/utils/apiClient'
import type {
  LoginRequest,
  RegisterRequest,
  RefreshTokenRequest,
  AssignRoleRequest,
  AuthTokenResponse,
} from '../types'

const BASE = '/api/auth'

export const authApi = {
  login: (payload: LoginRequest) =>
    apiClient.post<AuthTokenResponse>(`${BASE}/login`, payload).then((r) => r.data),

  register: (payload: RegisterRequest) =>
    apiClient.post<AuthTokenResponse>(`${BASE}/register`, payload).then((r) => r.data),

  logout: (userId: string) =>
    apiClient.post(`${BASE}/logout`, { userId }).then((r) => r.data),

  refreshToken: (payload: RefreshTokenRequest) =>
    apiClient.post<AuthTokenResponse>(`${BASE}/refresh-token`, payload).then((r) => r.data),

  assignRole: (payload: AssignRoleRequest) =>
    apiClient.post(`${BASE}/assign-role`, payload).then((r) => r.data),
}
