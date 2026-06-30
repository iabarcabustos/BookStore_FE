import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { authApi } from '../api/authApi'
import { decodeToken } from '../../../shared/utils/jwtUtils'
import { extractApiError } from '../../../shared/utils/apiClient'
import type { AuthUser, LoginRequest, RegisterRequest } from '../types'

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  refreshToken: string | null
  tokenExpiresAt: string | null
  status: RequestStatus
  error: string | null
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  tokenExpiresAt: null,
  status: 'idle',
  error: null,
}

// ─── localStorage helpers ──────────────────────────────────────────────────

function persistAuth(
  accessToken: string,
  refreshToken: string,
  tokenExpiresAt: string,
  user: AuthUser,
): void {
  localStorage.setItem('accessToken', accessToken)
  localStorage.setItem('refreshToken', refreshToken)
  localStorage.setItem('tokenExpiresAt', tokenExpiresAt)
  localStorage.setItem('authUser', JSON.stringify(user))
}

export function clearPersistedAuth(): void {
  localStorage.removeItem('accessToken')
  localStorage.removeItem('refreshToken')
  localStorage.removeItem('tokenExpiresAt')
  localStorage.removeItem('authUser')
}

// ─── Shared payload type ───────────────────────────────────────────────────

interface AuthPayload {
  user: AuthUser
  accessToken: string
  refreshToken: string
  tokenExpiresAt: string
}

function buildAuthPayload(
  accessToken: string,
  refreshToken: string,
  expiresAt: string,
): AuthPayload {
  const decoded = decodeToken(accessToken)
  const user: AuthUser = {
    userId: decoded?.userId ?? '',
    email: decoded?.email ?? '',
    displayName: decoded?.displayName ?? '',
    roles: decoded?.roles ?? [],
  }
  persistAuth(accessToken, refreshToken, expiresAt, user)
  return { user, accessToken, refreshToken, tokenExpiresAt: expiresAt }
}

// ─── Thunks ────────────────────────────────────────────────────────────────

export const loginUser = createAsyncThunk<AuthPayload, LoginRequest>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const res = await authApi.login(credentials)
      return buildAuthPayload(res.accessToken, res.refreshToken, res.expiresAt)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

export const registerUser = createAsyncThunk<AuthPayload, RegisterRequest>(
  'auth/register',
  async (data, { rejectWithValue }) => {
    try {
      const res = await authApi.register(data)
      return buildAuthPayload(res.accessToken, res.refreshToken, res.expiresAt)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

export const logoutUser = createAsyncThunk<void, void>(
  'auth/logout',
  async (_, { getState }) => {
    const { auth } = getState() as { auth: AuthState }
    if (auth.user?.userId) {
      try {
        await authApi.logout(auth.user.userId)
      } catch {
        // Always clear local state regardless of server response
      }
    }
    clearPersistedAuth()
  },
)

export const refreshAccessToken = createAsyncThunk<AuthPayload, void>(
  'auth/refreshToken',
  async (_, { getState, rejectWithValue }) => {
    const { auth } = getState() as { auth: AuthState }
    if (!auth.user?.userId || !auth.refreshToken) {
      return rejectWithValue('No refresh token available')
    }
    try {
      const res = await authApi.refreshToken({
        userId: auth.user.userId,
        refreshToken: auth.refreshToken,
      })
      return buildAuthPayload(res.accessToken, res.refreshToken, res.expiresAt)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

// ─── Slice ─────────────────────────────────────────────────────────────────

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Dispatch this once on app start (in main.tsx) to restore a persisted session.
    hydrateAuth(state) {
      try {
        const accessToken = localStorage.getItem('accessToken')
        const refreshToken = localStorage.getItem('refreshToken')
        const tokenExpiresAt = localStorage.getItem('tokenExpiresAt')
        const userRaw = localStorage.getItem('authUser')
        if (accessToken && tokenExpiresAt && new Date(tokenExpiresAt) > new Date()) {
          state.accessToken = accessToken
          state.refreshToken = refreshToken
          state.tokenExpiresAt = tokenExpiresAt
          state.user = userRaw ? (JSON.parse(userRaw) as AuthUser) : null
        } else {
          clearPersistedAuth()
        }
      } catch {
        // Ignore storage or parse errors
      }
    },
    clearAuthError(state) {
      state.error = null
      state.status = 'idle'
    },
  },
  extraReducers: (builder) => {
    // ── loginUser ────────────────────────────────────────────────────────
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.refreshToken = action.payload.refreshToken
        state.tokenExpiresAt = action.payload.tokenExpiresAt
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'failed'
        state.error = (action.payload as string) ?? action.error.message ?? 'Login failed'
      })

    // ── registerUser ─────────────────────────────────────────────────────
    builder
      .addCase(registerUser.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.refreshToken = action.payload.refreshToken
        state.tokenExpiresAt = action.payload.tokenExpiresAt
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = 'failed'
        state.error = (action.payload as string) ?? action.error.message ?? 'Registration failed'
      })

    // ── logoutUser ───────────────────────────────────────────────────────
    builder
      .addCase(logoutUser.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.status = 'idle'
        state.user = null
        state.accessToken = null
        state.refreshToken = null
        state.tokenExpiresAt = null
        state.error = null
      })
      .addCase(logoutUser.rejected, (state) => {
        // Still wipe local state even when server-side logout fails
        state.status = 'idle'
        state.user = null
        state.accessToken = null
        state.refreshToken = null
        state.tokenExpiresAt = null
      })

    // ── refreshAccessToken ───────────────────────────────────────────────
    builder
      .addCase(refreshAccessToken.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(refreshAccessToken.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.refreshToken = action.payload.refreshToken
        state.tokenExpiresAt = action.payload.tokenExpiresAt
      })
      .addCase(refreshAccessToken.rejected, (state, action) => {
        state.status = 'failed'
        state.error = (action.payload as string) ?? 'Token refresh failed'
      })
  },
})

export const { hydrateAuth, clearAuthError } = authSlice.actions
export const authReducer = authSlice.reducer
