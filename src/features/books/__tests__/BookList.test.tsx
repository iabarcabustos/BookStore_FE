import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { BookList } from '../components/BookList'
import { booksReducer } from '../store/booksSlice'
import { cartReducer } from '../../cart/store/cartSlice'
import * as booksApiModule from '../api/booksApi'
import type { Book } from '../types'
import type { PagedResponse } from '../../../shared/types/api.types'

vi.mock('../api/booksApi')

// ─── Fixtures ──────────────────────────────────────────────────────────────

const makeBook = (overrides: Partial<Book> = {}): Book => ({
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
  ...overrides,
})

const twoBooks: Book[] = [
  makeBook({ id: 'b1', title: 'Clean Code' }),
  makeBook({ id: 'b2', title: 'The Pragmatic Programmer' }),
]

const makePagedResponse = (
  items: Book[],
  extra: Partial<PagedResponse<Book>> = {},
): PagedResponse<Book> => ({
  items,
  page: 1,
  pageSize: 10,
  totalCount: items.length,
  totalPages: 1,
  ...extra,
})

// ─── Helpers ───────────────────────────────────────────────────────────────

function renderBookList() {
  const store = configureStore({ reducer: { books: booksReducer, cart: cartReducer } })
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <BookList />
      </MemoryRouter>
    </Provider>,
  )
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('BookList', () => {
  beforeEach(() => vi.resetAllMocks())

  // ── Loading state ──────────────────────────────────────────────────────

  it('shows a loading indicator while fetching', () => {
    vi.mocked(booksApiModule.booksApi.getAll).mockReturnValue(new Promise(() => {}))
    renderBookList()
    expect(screen.getByRole('status')).toHaveTextContent('Loading books...')
  })

  // ── Success state ──────────────────────────────────────────────────────

  it('renders all book cards after a successful fetch', async () => {
    vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(makePagedResponse(twoBooks))
    renderBookList()
    expect(await screen.findByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('The Pragmatic Programmer')).toBeInTheDocument()
  })

  it('renders one card per book', async () => {
    vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(makePagedResponse(twoBooks))
    renderBookList()
    await screen.findByText('Clean Code')
    expect(screen.getAllByRole('button', { name: /^Book:/i })).toHaveLength(2)
  })

  // ── Empty state ────────────────────────────────────────────────────────

  it('shows empty state when the server returns no books', async () => {
    vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(makePagedResponse([]))
    renderBookList()
    expect(await screen.findByText('No books found.')).toBeInTheDocument()
  })

  // ── Error state ────────────────────────────────────────────────────────

  it('shows an error alert when the fetch fails', async () => {
    vi.mocked(booksApiModule.booksApi.getAll).mockRejectedValue(new Error('Server error'))
    renderBookList()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  // ── Pagination ─────────────────────────────────────────────────────────

  it('does not render pagination when there is only one page', async () => {
    vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(makePagedResponse(twoBooks))
    renderBookList()
    await screen.findByText('Clean Code')
    expect(screen.queryByLabelText('Pagination')).not.toBeInTheDocument()
  })

  it('renders pagination controls when totalPages > 1', async () => {
    vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(
      makePagedResponse(twoBooks, { totalPages: 3, totalCount: 30 }),
    )
    renderBookList()
    await screen.findByText('Clean Code')
    expect(screen.getByLabelText('Pagination')).toBeInTheDocument()
    expect(screen.getByLabelText('Previous page')).toBeDisabled()
    expect(screen.getByLabelText('Next page')).not.toBeDisabled()
  })

  it('advances to the next page when Next is clicked', async () => {
    const user = userEvent.setup()
    vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(
      makePagedResponse(twoBooks, { totalPages: 3, totalCount: 30 }),
    )
    renderBookList()
    await screen.findByText('Clean Code')
    await user.click(screen.getByLabelText('Next page'))
    expect(vi.mocked(booksApiModule.booksApi.getAll)).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2 }),
    )
  })
})
