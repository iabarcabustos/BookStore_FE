import { useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import {
  loginUser,
  registerUser,
  logoutUser,
  refreshAccessToken,
  clearAuthError,
} from '../store/authSlice'
import type { LoginRequest, RegisterRequest } from '../types'

export function useAuth() {
  const dispatch = useAppDispatch()
  const { user, accessToken, status, error } = useAppSelector((s) => s.auth)

  // Stable references — dispatch is guaranteed stable by RTK, so these never change.
  const login = useCallback((data: LoginRequest) => dispatch(loginUser(data)), [dispatch])
  const register = useCallback((data: RegisterRequest) => dispatch(registerUser(data)), [dispatch])
  const logout = useCallback(() => dispatch(logoutUser()), [dispatch])
  const refresh = useCallback(() => dispatch(refreshAccessToken()), [dispatch])
  const clearError = useCallback(() => dispatch(clearAuthError()), [dispatch])

  return {
    user,
    isAuthenticated: !!accessToken,
    isAdmin: user?.roles.includes('Admin') ?? false,
    status,
    error,
    login,
    register,
    logout,
    refresh,
    clearError,
  }
}
