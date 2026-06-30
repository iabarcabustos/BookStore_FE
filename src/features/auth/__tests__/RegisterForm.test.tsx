import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { RegisterForm } from '../components/RegisterForm'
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
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'new@example.com',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'New User',
  exp: Math.floor(Date.now() / 1000) + 900,
})

const mockAuthResponse: AuthTokenResponse = {
  accessToken: mockToken,
  refreshToken: 'rt',
  expiresAt: new Date(Date.now() + 900_000).toISOString(),
}

// ─── Helper ─────────────────────────────────────────────────────────────────

function renderRegisterForm() {
  const store = configureStore({
    reducer: { auth: authReducer, books: booksReducer },
  })
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/register']}>
          <RegisterForm />
        </MemoryRouter>
      </Provider>,
    ),
  }
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('RegisterForm', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
  })

  // ── Rendering ──────────────────────────────────────────────────────────

  it('renders display name, email and password inputs', () => {
    renderRegisterForm()
    expect(screen.getByLabelText('Display name')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  it('renders the submit button', () => {
    renderRegisterForm()
    expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument()
  })

  it('renders a link back to the login page', () => {
    renderRegisterForm()
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
  })

  it('renders a password hint', () => {
    renderRegisterForm()
    expect(screen.getByText(/min 8 chars/i)).toBeInTheDocument()
  })

  // ── Loading state ──────────────────────────────────────────────────────

  it('disables the button and shows "Creating account..." while loading', async () => {
    vi.mocked(authApiModule.authApi.register).mockReturnValue(new Promise(() => {}))
    const user = userEvent.setup()
    renderRegisterForm()

    await user.type(screen.getByLabelText('Display name'), 'New User')
    await user.type(screen.getByLabelText('Email'), 'new@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByRole('button', { name: /creating account/i })).toBeDisabled()
  })

  // ── Submission ─────────────────────────────────────────────────────────

  it('dispatches registerUser with all three fields on submit', async () => {
    vi.mocked(authApiModule.authApi.register).mockResolvedValue(mockAuthResponse)
    const user = userEvent.setup()
    renderRegisterForm()

    await user.type(screen.getByLabelText('Display name'), 'New User')
    await user.type(screen.getByLabelText('Email'), 'new@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(vi.mocked(authApiModule.authApi.register)).toHaveBeenCalledWith({
      displayName: 'New User',
      email: 'new@example.com',
      password: 'Password1!',
    })
  })

  it('trims display name and email before submitting', async () => {
    vi.mocked(authApiModule.authApi.register).mockResolvedValue(mockAuthResponse)
    const user = userEvent.setup()
    renderRegisterForm()

    await user.type(screen.getByLabelText('Display name'), '  New User  ')
    await user.type(screen.getByLabelText('Email'), '  new@example.com  ')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(vi.mocked(authApiModule.authApi.register)).toHaveBeenCalledWith(
      expect.objectContaining({ displayName: 'New User', email: 'new@example.com' }),
    )
  })

  // ── Error state ────────────────────────────────────────────────────────

  it('shows an error alert when registration fails', async () => {
    vi.mocked(authApiModule.authApi.register).mockRejectedValue(new Error('Email already taken'))
    const user = userEvent.setup()
    renderRegisterForm()

    await user.type(screen.getByLabelText('Display name'), 'New User')
    await user.type(screen.getByLabelText('Email'), 'taken@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password1!')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('re-enables the button after a failed registration', async () => {
    vi.mocked(authApiModule.authApi.register).mockRejectedValue(new Error('Conflict'))
    const user = userEvent.setup()
    renderRegisterForm()

    await user.type(screen.getByLabelText('Display name'), 'X')
    await user.type(screen.getByLabelText('Email'), 'x@y.com')
    await user.type(screen.getByLabelText('Password'), 'pass')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    const btn = await screen.findByRole('button', { name: /create account/i })
    expect(btn).not.toBeDisabled()
  })
})
