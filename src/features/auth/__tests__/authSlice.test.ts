import { configureStore } from '@reduxjs/toolkit'
import {
  authReducer,
  loginUser,
  registerUser,
  logoutUser,
  refreshAccessToken,
  hydrateAuth,
  clearAuthError,
  clearPersistedAuth,
} from '../store/authSlice'
import * as authApiModule from '../api/authApi'
import type { AuthTokenResponse } from '../types'

vi.mock('../api/authApi')

// ─── JWT test helper ────────────────────────────────────────────────────────
// Produces a syntactically valid, decodable JWT without a real signature.
function createTestJwt(claims: Record<string, unknown>): string {
  const b64url = (s: string) =>
    btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = b64url(JSON.stringify(claims))
  return `${header}.${payload}.test-sig`
}

const mockToken = createTestJwt({
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': 'user-123',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'test@example.com',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Test User',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'User',
  exp: Math.floor(Date.now() / 1000) + 900,
})

const mockAuthResponse: AuthTokenResponse = {
  accessToken: mockToken,
  refreshToken: 'mock-refresh-token',
  expiresAt: new Date(Date.now() + 900_000).toISOString(),
}

function makeStore() {
  return configureStore({ reducer: { auth: authReducer } })
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('authSlice', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
  })

  // ── Initial state ──────────────────────────────────────────────────────

  describe('initial state', () => {
    it('starts unauthenticated with idle status', () => {
      const { auth } = makeStore().getState()
      expect(auth.user).toBeNull()
      expect(auth.accessToken).toBeNull()
      expect(auth.status).toBe('idle')
      expect(auth.error).toBeNull()
    })
  })

  // ── hydrateAuth ────────────────────────────────────────────────────────

  describe('hydrateAuth', () => {
    it('restores state from localStorage when a valid token is present', () => {
      const futureDate = new Date(Date.now() + 900_000).toISOString()
      localStorage.setItem('accessToken', 'stored-token')
      localStorage.setItem('refreshToken', 'stored-refresh')
      localStorage.setItem('tokenExpiresAt', futureDate)
      localStorage.setItem(
        'authUser',
        JSON.stringify({ userId: 'u1', email: 'a@b.com', displayName: 'Alice', roles: [] }),
      )

      const store = makeStore()
      store.dispatch(hydrateAuth())
      const { auth } = store.getState()

      expect(auth.accessToken).toBe('stored-token')
      expect(auth.user?.displayName).toBe('Alice')
    })

    it('does not restore state when token is expired', () => {
      const pastDate = new Date(Date.now() - 1000).toISOString()
      localStorage.setItem('accessToken', 'old-token')
      localStorage.setItem('tokenExpiresAt', pastDate)

      const store = makeStore()
      store.dispatch(hydrateAuth())

      expect(store.getState().auth.accessToken).toBeNull()
      expect(localStorage.getItem('accessToken')).toBeNull()
    })

    it('does nothing when localStorage is empty', () => {
      const store = makeStore()
      store.dispatch(hydrateAuth())
      expect(store.getState().auth.user).toBeNull()
    })
  })

  // ── clearAuthError ─────────────────────────────────────────────────────

  describe('clearAuthError', () => {
    it('resets status and error', () => {
      const store = makeStore()
      store.dispatch(loginUser.rejected(new Error(), '', { email: '', password: '' }, 'Bad credentials'))
      store.dispatch(clearAuthError())
      const { auth } = store.getState()
      expect(auth.status).toBe('idle')
      expect(auth.error).toBeNull()
    })
  })

  // ── loginUser ──────────────────────────────────────────────────────────

  describe('loginUser', () => {
    it('sets status to loading when pending', () => {
      const store = makeStore()
      store.dispatch(loginUser.pending('', { email: '', password: '' }))
      expect(store.getState().auth.status).toBe('loading')
    })

    it('sets user, tokens and status to succeeded on success', async () => {
      vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
      const store = makeStore()
      await store.dispatch(loginUser({ email: 'test@example.com', password: 'Password1!' }))
      const { auth } = store.getState()
      expect(auth.status).toBe('succeeded')
      expect(auth.user?.email).toBe('test@example.com')
      expect(auth.user?.displayName).toBe('Test User')
      expect(auth.accessToken).toBe(mockToken)
      expect(auth.refreshToken).toBe('mock-refresh-token')
    })

    it('persists tokens to localStorage on success', async () => {
      vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
      const store = makeStore()
      await store.dispatch(loginUser({ email: 'test@example.com', password: 'Password1!' }))
      expect(localStorage.getItem('accessToken')).toBe(mockToken)
      expect(localStorage.getItem('refreshToken')).toBe('mock-refresh-token')
    })

    it('sets status to failed and records error on rejection', async () => {
      vi.mocked(authApiModule.authApi.login).mockRejectedValue(new Error('Invalid credentials'))
      const store = makeStore()
      await store.dispatch(loginUser({ email: 'x@y.com', password: 'wrong' }))
      const { auth } = store.getState()
      expect(auth.status).toBe('failed')
      expect(auth.error).toBeTruthy()
    })
  })

  // ── registerUser ───────────────────────────────────────────────────────

  describe('registerUser', () => {
    it('sets user and tokens on successful registration', async () => {
      vi.mocked(authApiModule.authApi.register).mockResolvedValue(mockAuthResponse)
      const store = makeStore()
      await store.dispatch(
        registerUser({ displayName: 'Test User', email: 'test@example.com', password: 'Password1!' }),
      )
      const { auth } = store.getState()
      expect(auth.status).toBe('succeeded')
      expect(auth.user?.displayName).toBe('Test User')
    })

    it('sets error on registration failure', async () => {
      vi.mocked(authApiModule.authApi.register).mockRejectedValue(new Error('Email taken'))
      const store = makeStore()
      await store.dispatch(
        registerUser({ displayName: 'X', email: 'taken@example.com', password: 'Password1!' }),
      )
      const { auth } = store.getState()
      expect(auth.status).toBe('failed')
      expect(auth.error).toBeTruthy()
    })
  })

  // ── logoutUser ─────────────────────────────────────────────────────────

  describe('logoutUser', () => {
    it('clears user and tokens in state after logout', async () => {
      vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
      vi.mocked(authApiModule.authApi.logout).mockResolvedValue(undefined)
      const store = makeStore()
      await store.dispatch(loginUser({ email: 'test@example.com', password: 'Password1!' }))
      await store.dispatch(logoutUser())
      const { auth } = store.getState()
      expect(auth.user).toBeNull()
      expect(auth.accessToken).toBeNull()
      expect(auth.status).toBe('idle')
    })

    it('clears localStorage after logout', async () => {
      vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
      vi.mocked(authApiModule.authApi.logout).mockResolvedValue(undefined)
      const store = makeStore()
      await store.dispatch(loginUser({ email: 'test@example.com', password: 'Password1!' }))
      await store.dispatch(logoutUser())
      expect(localStorage.getItem('accessToken')).toBeNull()
    })

    it('still clears local state when server-side logout fails', async () => {
      vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
      vi.mocked(authApiModule.authApi.logout).mockRejectedValue(new Error('Network error'))
      const store = makeStore()
      await store.dispatch(loginUser({ email: 'test@example.com', password: 'Password1!' }))
      await store.dispatch(logoutUser())
      expect(store.getState().auth.user).toBeNull()
    })
  })

  // ── refreshAccessToken ─────────────────────────────────────────────────

  describe('refreshAccessToken', () => {
    it('updates tokens on successful refresh', async () => {
      const newToken = createTestJwt({
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': 'user-123',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'test@example.com',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Test User',
        exp: Math.floor(Date.now() / 1000) + 900,
      })
      const newResponse: AuthTokenResponse = { ...mockAuthResponse, accessToken: newToken }

      vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
      vi.mocked(authApiModule.authApi.refreshToken).mockResolvedValue(newResponse)

      const store = makeStore()
      await store.dispatch(loginUser({ email: 'test@example.com', password: 'Password1!' }))
      await store.dispatch(refreshAccessToken())

      expect(store.getState().auth.accessToken).toBe(newToken)
      expect(store.getState().auth.status).toBe('succeeded')
    })

    it('rejects when no refresh token is in state', async () => {
      const store = makeStore()
      await store.dispatch(refreshAccessToken())
      expect(store.getState().auth.status).toBe('failed')
    })
  })

  // ── clearPersistedAuth (utility) ───────────────────────────────────────

  describe('clearPersistedAuth', () => {
    it('removes all auth keys from localStorage', () => {
      localStorage.setItem('accessToken', 'x')
      localStorage.setItem('refreshToken', 'y')
      localStorage.setItem('tokenExpiresAt', 'z')
      localStorage.setItem('authUser', '{}')
      clearPersistedAuth()
      expect(localStorage.getItem('accessToken')).toBeNull()
      expect(localStorage.getItem('refreshToken')).toBeNull()
      expect(localStorage.getItem('tokenExpiresAt')).toBeNull()
      expect(localStorage.getItem('authUser')).toBeNull()
    })
  })
})
