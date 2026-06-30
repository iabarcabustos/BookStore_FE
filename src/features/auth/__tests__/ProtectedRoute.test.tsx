import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { authReducer } from '../store/authSlice'
import type { AuthState } from '../store/authSlice'

// ─── Auth state fixtures ───────────────────────────────────────────────────

const baseState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  tokenExpiresAt: null,
  status: 'idle',
  error: null,
}

const authenticatedState: AuthState = {
  ...baseState,
  accessToken: 'mock-token',
  user: { userId: 'u1', email: 'user@example.com', displayName: 'User', roles: ['User'] },
  status: 'succeeded',
}

const adminState: AuthState = {
  ...authenticatedState,
  user: { userId: 'u1', email: 'admin@example.com', displayName: 'Admin', roles: ['Admin'] },
}

// ─── Render helper ─────────────────────────────────────────────────────────

function renderRoute(authState: AuthState, requireAdmin = false) {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: authState },
  })
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route element={<ProtectedRoute requireAdmin={requireAdmin} />}>
            <Route path="/protected" element={<div>Protected Content</div>} />
          </Route>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/books" element={<div>Books Page</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('ProtectedRoute', () => {
  // ── Unauthenticated ────────────────────────────────────────────────────

  it('redirects to /login when the user is not authenticated', () => {
    renderRoute(baseState)
    expect(screen.getByText('Login Page')).toBeInTheDocument()
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
  })

  // ── Authenticated (non-admin) ──────────────────────────────────────────

  it('renders child content when the user is authenticated', () => {
    renderRoute(authenticatedState)
    expect(screen.getByText('Protected Content')).toBeInTheDocument()
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument()
  })

  it('renders child content for an authenticated non-admin when requireAdmin is false', () => {
    renderRoute(authenticatedState, false)
    expect(screen.getByText('Protected Content')).toBeInTheDocument()
  })

  // ── Admin guard ────────────────────────────────────────────────────────

  it('redirects to /books when requireAdmin is true but the user does not have the Admin role', () => {
    renderRoute(authenticatedState, true)
    expect(screen.getByText('Books Page')).toBeInTheDocument()
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument()
  })

  it('renders child content when requireAdmin is true and the user has the Admin role', () => {
    renderRoute(adminState, true)
    expect(screen.getByText('Protected Content')).toBeInTheDocument()
    expect(screen.queryByText('Books Page')).not.toBeInTheDocument()
  })
})
