import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { BookDetail } from '../components/BookDetail'
import { useBook, useBookMutations } from '../hooks/useBooks'
import { useAuth } from '../../auth/hooks/useAuth'
import type { Book } from '../types'

vi.mock('../hooks/useBooks', () => ({
  useBook: vi.fn(),
  useBookMutations: vi.fn(),
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

// ─── Fixtures ──────────────────────────────────────────────────────────────

const mockBook: Book = {
  id: 'b1',
  title: 'Clean Code',
  isbn: '9780132350884',
  price: 39.99,
  stockQuantity: 10,
  publishedDate: '2008-08-01T00:00:00',
  createdAt: '2024-01-01T00:00:00',
  updatedAt: '2024-01-01T00:00:00',
  genre: 'Technology',
  authors: ['Robert C. Martin'],
}

function makeMutations(overrides: Record<string, unknown> = {}) {
  return {
    remove: vi.fn().mockResolvedValue(undefined),
    mutationStatus: 'idle' as const,
    error: null,
    create: vi.fn(),
    update: vi.fn(),
    resetStatus: vi.fn(),
    ...overrides,
  }
}

function makeUserAuth() {
  return {
    isAdmin: false,
    isAuthenticated: true,
    user: { userId: 'u1', email: 'user@example.com', displayName: 'User', roles: ['User'] },
    status: 'succeeded' as const,
    error: null,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
    clearError: vi.fn(),
  }
}

function makeAdminAuth() {
  return {
    ...makeUserAuth(),
    isAdmin: true,
    user: { userId: 'u1', email: 'admin@example.com', displayName: 'Admin', roles: ['Admin'] },
  }
}

// ─── Render helper ─────────────────────────────────────────────────────────

function renderBookDetail() {
  return render(
    <MemoryRouter initialEntries={['/books/b1']}>
      <Routes>
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="/books" element={<div>Books List</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

// ─── Setup ─────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.mocked(useBook).mockReturnValue({ book: mockBook, status: 'succeeded', error: null })
  vi.mocked(useBookMutations).mockReturnValue(makeMutations())
  vi.mocked(useAuth).mockReturnValue(makeUserAuth())
})

afterEach(() => {
  vi.resetAllMocks()
})

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('BookDetail', () => {
  // ── Loading / error states ─────────────────────────────────────────────

  it('shows a loading indicator when status is loading', () => {
    vi.mocked(useBook).mockReturnValue({ book: null, status: 'loading', error: null })
    renderBookDetail()
    expect(screen.getByRole('status')).toHaveTextContent('Loading book...')
  })

  it('shows an error alert when status is failed', () => {
    vi.mocked(useBook).mockReturnValue({ book: null, status: 'failed', error: 'Not found' })
    renderBookDetail()
    expect(screen.getByRole('alert')).toHaveTextContent('Not found')
  })

  // ── Book metadata ──────────────────────────────────────────────────────

  it('renders the book title as a heading', () => {
    renderBookDetail()
    expect(screen.getByRole('heading', { name: 'Clean Code' })).toBeInTheDocument()
  })

  it('renders the ISBN', () => {
    renderBookDetail()
    expect(screen.getByText('9780132350884')).toBeInTheDocument()
  })

  it('renders the genre', () => {
    renderBookDetail()
    expect(screen.getByText('Technology')).toBeInTheDocument()
  })

  it('renders the authors joined by comma', () => {
    renderBookDetail()
    expect(screen.getByText('Robert C. Martin')).toBeInTheDocument()
  })

  it('renders the price formatted to 2 decimal places', () => {
    renderBookDetail()
    expect(screen.getByText('$39.99')).toBeInTheDocument()
  })

  // ── Role-based actions ─────────────────────────────────────────────────

  it('does not show Edit or Delete buttons for non-admin users', () => {
    renderBookDetail()
    expect(screen.queryByRole('button', { name: /edit book/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete book/i })).not.toBeInTheDocument()
  })

  it('shows Edit and Delete buttons for admin users', () => {
    vi.mocked(useAuth).mockReturnValue(makeAdminAuth())
    renderBookDetail()
    expect(screen.getByRole('button', { name: /edit book/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /delete book/i })).toBeInTheDocument()
  })

  // ── Delete flow ────────────────────────────────────────────────────────

  it('opens a ConfirmDialog when Delete Book is clicked', async () => {
    vi.mocked(useAuth).mockReturnValue(makeAdminAuth())
    const user = userEvent.setup()
    renderBookDetail()
    await user.click(screen.getByRole('button', { name: /delete book/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('calls remove with the book id and navigates to /books after confirming delete', async () => {
    const remove = vi.fn().mockResolvedValue(undefined)
    vi.mocked(useBookMutations).mockReturnValue(makeMutations({ remove }))
    vi.mocked(useAuth).mockReturnValue(makeAdminAuth())
    const user = userEvent.setup()
    renderBookDetail()
    await user.click(screen.getByRole('button', { name: /delete book/i }))
    await user.click(screen.getByRole('button', { name: /delete permanently/i }))
    expect(remove).toHaveBeenCalledWith('b1')
    expect(await screen.findByText('Books List')).toBeInTheDocument()
  })

  it('closes the ConfirmDialog when Cancel is clicked', async () => {
    vi.mocked(useAuth).mockReturnValue(makeAdminAuth())
    const user = userEvent.setup()
    renderBookDetail()
    await user.click(screen.getByRole('button', { name: /delete book/i }))
    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  // ── Edit mode ──────────────────────────────────────────────────────────

  it('shows the BookForm when Edit Book is clicked', async () => {
    vi.mocked(useAuth).mockReturnValue(makeAdminAuth())
    const user = userEvent.setup()
    renderBookDetail()
    await user.click(screen.getByRole('button', { name: /edit book/i }))
    expect(screen.getByRole('form', { name: /edit book form/i })).toBeInTheDocument()
  })
})
