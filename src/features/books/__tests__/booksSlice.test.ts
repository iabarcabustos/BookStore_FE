import { configureStore } from '@reduxjs/toolkit'
import {
  booksReducer,
  fetchBooks,
  fetchBookById,
  createBook,
  updateBook,
  deleteBook,
  clearSelectedBook,
  resetMutationStatus,
} from '../store/booksSlice'
import * as booksApiModule from '../api/booksApi'
import type { Book } from '../types'
import type { PagedResponse } from '../../../shared/types/api.types'

vi.mock('../api/booksApi')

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

const mockPaged: PagedResponse<Book> = {
  items: [mockBook],
  page: 1,
  pageSize: 10,
  totalCount: 1,
  totalPages: 1,
}

function makeStore() {
  return configureStore({ reducer: { books: booksReducer } })
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('booksSlice', () => {
  beforeEach(() => vi.resetAllMocks())

  // ── Initial state ──────────────────────────────────────────────────────

  describe('initial state', () => {
    it('starts with empty items and idle statuses', () => {
      const { books } = makeStore().getState()
      expect(books.items).toEqual([])
      expect(books.selectedBook).toBeNull()
      expect(books.listStatus).toBe('idle')
      expect(books.detailStatus).toBe('idle')
      expect(books.mutationStatus).toBe('idle')
      expect(books.error).toBeNull()
    })
  })

  // ── Synchronous reducers ───────────────────────────────────────────────

  describe('clearSelectedBook', () => {
    it('resets selectedBook and detailStatus to idle', () => {
      const store = makeStore()
      store.dispatch(fetchBookById.fulfilled(mockBook, '', 'b1'))
      store.dispatch(clearSelectedBook())
      const { books } = store.getState()
      expect(books.selectedBook).toBeNull()
      expect(books.detailStatus).toBe('idle')
    })
  })

  describe('resetMutationStatus', () => {
    it('resets mutationStatus and clears error', () => {
      const store = makeStore()
      store.dispatch(createBook.rejected(new Error(), '', mockBook, 'Something failed'))
      store.dispatch(resetMutationStatus())
      const { books } = store.getState()
      expect(books.mutationStatus).toBe('idle')
      expect(books.error).toBeNull()
    })
  })

  // ── fetchBooks ─────────────────────────────────────────────────────────

  describe('fetchBooks', () => {
    it('sets listStatus to loading on pending', () => {
      const store = makeStore()
      store.dispatch(fetchBooks.pending('', {}))
      expect(store.getState().books.listStatus).toBe('loading')
    })

    it('populates items and pagination on success', async () => {
      vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(mockPaged)
      const store = makeStore()
      await store.dispatch(fetchBooks({}))
      const { books } = store.getState()
      expect(books.listStatus).toBe('succeeded')
      expect(books.items).toHaveLength(1)
      expect(books.items[0].id).toBe('b1')
      expect(books.pagination).toEqual({ page: 1, pageSize: 10, totalCount: 1, totalPages: 1 })
    })

    it('sets listStatus to failed and records error on rejection', async () => {
      vi.mocked(booksApiModule.booksApi.getAll).mockRejectedValue(new Error('Network error'))
      const store = makeStore()
      await store.dispatch(fetchBooks({}))
      const { books } = store.getState()
      expect(books.listStatus).toBe('failed')
      expect(books.error).toBeTruthy()
    })
  })

  // ── fetchBookById ──────────────────────────────────────────────────────

  describe('fetchBookById', () => {
    it('sets selectedBook and detailStatus to succeeded on success', async () => {
      vi.mocked(booksApiModule.booksApi.getById).mockResolvedValue(mockBook)
      const store = makeStore()
      await store.dispatch(fetchBookById('b1'))
      const { books } = store.getState()
      expect(books.detailStatus).toBe('succeeded')
      expect(books.selectedBook?.id).toBe('b1')
    })

    it('sets detailStatus to failed on rejection', async () => {
      vi.mocked(booksApiModule.booksApi.getById).mockRejectedValue(new Error('Not found'))
      const store = makeStore()
      await store.dispatch(fetchBookById('bad-id'))
      expect(store.getState().books.detailStatus).toBe('failed')
    })
  })

  // ── createBook ─────────────────────────────────────────────────────────

  describe('createBook', () => {
    it('prepends book to items and increments totalCount on success', async () => {
      vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(mockPaged)
      vi.mocked(booksApiModule.booksApi.create).mockResolvedValue({
        ...mockBook,
        id: 'b2',
        title: 'New Book',
      })
      const store = makeStore()
      await store.dispatch(fetchBooks({}))
      await store.dispatch(
        createBook({
          title: 'New Book',
          isbn: '9781234567890',
          genre: 'Technology',
          authors: ['Jane Doe'],
          price: 29.99,
          stockQuantity: 5,
          publishedDate: '2024-01-01',
        }),
      )
      const { books } = store.getState()
      expect(books.mutationStatus).toBe('succeeded')
      expect(books.items[0].id).toBe('b2')
      expect(books.pagination?.totalCount).toBe(2)
    })

    it('sets mutationStatus to failed on rejection', async () => {
      vi.mocked(booksApiModule.booksApi.create).mockRejectedValue(new Error('Conflict'))
      const store = makeStore()
      await store.dispatch(
        createBook({
          title: 'Dup',
          isbn: '9780132350884',
          genre: 'Tech',
          authors: ['X'],
          price: 10,
          stockQuantity: 1,
          publishedDate: '2024-01-01',
        }),
      )
      expect(store.getState().books.mutationStatus).toBe('failed')
    })
  })

  // ── updateBook ─────────────────────────────────────────────────────────

  describe('updateBook', () => {
    it('replaces book in items list on success', async () => {
      const updated = { ...mockBook, title: 'Updated Title' }
      vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(mockPaged)
      vi.mocked(booksApiModule.booksApi.update).mockResolvedValue(updated)
      const store = makeStore()
      await store.dispatch(fetchBooks({}))
      await store.dispatch(
        updateBook({
          id: 'b1',
          data: {
            title: 'Updated Title',
            isbn: mockBook.isbn,
            genre: 'Technology',
            authors: ['Robert C. Martin'],
            price: mockBook.price,
            stockQuantity: mockBook.stockQuantity,
            publishedDate: '2008-08-01',
          },
        }),
      )
      const { books } = store.getState()
      expect(books.mutationStatus).toBe('succeeded')
      expect(books.items[0].title).toBe('Updated Title')
    })

    it('also updates selectedBook if it is the same entity', async () => {
      const updated = { ...mockBook, title: 'Updated Title' }
      vi.mocked(booksApiModule.booksApi.getById).mockResolvedValue(mockBook)
      vi.mocked(booksApiModule.booksApi.update).mockResolvedValue(updated)
      const store = makeStore()
      await store.dispatch(fetchBookById('b1'))
      await store.dispatch(
        updateBook({
          id: 'b1',
          data: {
            title: 'Updated Title',
            isbn: mockBook.isbn,
            genre: 'Technology',
            authors: ['Robert C. Martin'],
            price: mockBook.price,
            stockQuantity: mockBook.stockQuantity,
            publishedDate: '2008-08-01',
          },
        }),
      )
      expect(store.getState().books.selectedBook?.title).toBe('Updated Title')
    })
  })

  // ── deleteBook ─────────────────────────────────────────────────────────

  describe('deleteBook', () => {
    it('removes book from items and decrements totalCount on success', async () => {
      vi.mocked(booksApiModule.booksApi.getAll).mockResolvedValue(mockPaged)
      vi.mocked(booksApiModule.booksApi.remove).mockResolvedValue(undefined)
      const store = makeStore()
      await store.dispatch(fetchBooks({}))
      await store.dispatch(deleteBook('b1'))
      const { books } = store.getState()
      expect(books.mutationStatus).toBe('succeeded')
      expect(books.items).toHaveLength(0)
      expect(books.pagination?.totalCount).toBe(0)
    })

    it('clears selectedBook if it was the deleted entity', async () => {
      vi.mocked(booksApiModule.booksApi.getById).mockResolvedValue(mockBook)
      vi.mocked(booksApiModule.booksApi.remove).mockResolvedValue(undefined)
      const store = makeStore()
      await store.dispatch(fetchBookById('b1'))
      await store.dispatch(deleteBook('b1'))
      expect(store.getState().books.selectedBook).toBeNull()
    })
  })
})
