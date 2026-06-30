import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { LoginForm } from '../components/LoginForm'
import { authReducer } from '../store/authSlice'
import { booksReducer } from '../../books/store/booksSlice'
import * as authApiModule from '../api/authApi'
import type { AuthTokenResponse } from '../types'

vi.mock('../api/authApi')

// ─── JWT test helper ────────────────────────────────────────────────────────

function createTestJwt(claims: Record<string, unknown>): string {
  const b64url = (s: string) =>
    btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  return `${b64url('{}')}.${b64url(JSON.stringify(claims))}.sig`
}

const mockToken = createTestJwt({
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': 'user-1',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'test@example.com',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Test User',
  exp: Math.floor(Date.now() / 1000) + 900,
})

const mockAuthResponse: AuthTokenResponse = {
  accessToken: mockToken,
  refreshToken: 'rt',
  expiresAt: new Date(Date.now() + 900_000).toISOString(),
}

// ─── Helper ─────────────────────────────────────────────────────────────────

function renderLoginForm(initialRoute = '/login') {
  const store = configureStore({
    reducer: { auth: authReducer, books: booksReducer },
  })
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[initialRoute]}>
          <LoginForm />
        </MemoryRouter>
      </Provider>,
    ),
  }
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('LoginForm', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
  })

  // ── Rendering ──────────────────────────────────────────────────────────

  it('renders email and password inputs', () => {
    renderLoginForm()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  it('renders the submit button', () => {
    renderLoginForm()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })

  it('renders a link to the register page', () => {
    renderLoginForm()
    expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument()
  })

  // ── Loading state ──────────────────────────────────────────────────────

  it('disables the button and shows "Signing in..." while loading', async () => {
    vi.mocked(authApiModule.authApi.login).mockReturnValue(new Promise(() => {}))
    const user = userEvent.setup()
    renderLoginForm()

    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('button', { name: /signing in/i })).toBeDisabled()
  })

  // ── Submission ─────────────────────────────────────────────────────────

  it('dispatches loginUser with the entered credentials', async () => {
    vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
    const user = userEvent.setup()
    renderLoginForm()

    await user.type(screen.getByLabelText('Email'), 'test@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(vi.mocked(authApiModule.authApi.login)).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'Password1!',
    })
  })

  it('trims leading/trailing whitespace from the email field', async () => {
    vi.mocked(authApiModule.authApi.login).mockResolvedValue(mockAuthResponse)
    const user = userEvent.setup()
    renderLoginForm()

    await user.type(screen.getByLabelText('Email'), '  test@example.com  ')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(vi.mocked(authApiModule.authApi.login)).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'test@example.com' }),
    )
  })

  // ── Error state ────────────────────────────────────────────────────────

  it('shows an error alert when login fails', async () => {
    vi.mocked(authApiModule.authApi.login).mockRejectedValue(new Error('Invalid credentials'))
    const user = userEvent.setup()
    renderLoginForm()

    await user.type(screen.getByLabelText('Email'), 'bad@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrongpass')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('re-enables the button after a failed login', async () => {
    vi.mocked(authApiModule.authApi.login).mockRejectedValue(new Error('Fail'))
    const user = userEvent.setup()
    renderLoginForm()

    await user.type(screen.getByLabelText('Email'), 'x@y.com')
    await user.type(screen.getByLabelText('Password'), 'pass')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    const btn = await screen.findByRole('button', { name: /sign in/i })
    expect(btn).not.toBeDisabled()
  })
})
