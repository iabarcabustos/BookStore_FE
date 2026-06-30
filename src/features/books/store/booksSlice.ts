import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { booksApi } from '../api/booksApi'
import { extractApiError } from '../../../shared/utils/apiClient'
import type { Book, CreateBookRequest, UpdateBookRequest, GetBooksParams } from '../types'
import type { PagedResponse } from '../../../shared/types/api.types'

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface Pagination {
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface BooksState {
  items: Book[]
  selectedBook: Book | null
  pagination: Pagination | null
  listStatus: RequestStatus
  detailStatus: RequestStatus
  mutationStatus: RequestStatus
  error: string | null
}

const initialState: BooksState = {
  items: [],
  selectedBook: null,
  pagination: null,
  listStatus: 'idle',
  detailStatus: 'idle',
  mutationStatus: 'idle',
  error: null,
}

// ─── Thunks ────────────────────────────────────────────────────────────────

export const fetchBooks = createAsyncThunk<PagedResponse<Book>, GetBooksParams>(
  'books/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      return await booksApi.getAll(params)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

export const fetchBookById = createAsyncThunk<Book, string>(
  'books/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await booksApi.getById(id)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

export const createBook = createAsyncThunk<Book, CreateBookRequest>(
  'books/create',
  async (payload, { rejectWithValue }) => {
    try {
      return await booksApi.create(payload)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

export const updateBook = createAsyncThunk<Book, { id: string; data: UpdateBookRequest }>(
  'books/update',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await booksApi.update(id, data)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

export const deleteBook = createAsyncThunk<string, string>(
  'books/delete',
  async (id, { rejectWithValue }) => {
    try {
      await booksApi.remove(id)
      return id
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

// ─── Slice ─────────────────────────────────────────────────────────────────

const booksSlice = createSlice({
  name: 'books',
  initialState,
  reducers: {
    clearSelectedBook(state) {
      state.selectedBook = null
      state.detailStatus = 'idle'
    },
    resetMutationStatus(state) {
      state.mutationStatus = 'idle'
      state.error = null
    },
    // Optimistic update helper exposed for testing
    _setItems(state, action: PayloadAction<Book[]>) {
      state.items = action.payload
    },
  },
  extraReducers: (builder) => {
    // fetchBooks
    builder
      .addCase(fetchBooks.pending, (state) => {
        state.listStatus = 'loading'
        state.error = null
      })
      .addCase(fetchBooks.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.items = action.payload.items
        state.pagination = {
          page: action.payload.page,
          pageSize: action.payload.pageSize,
          totalCount: action.payload.totalCount,
          totalPages: action.payload.totalPages,
        }
      })
      .addCase(fetchBooks.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.error = action.payload as string
      })

    // fetchBookById
    builder
      .addCase(fetchBookById.pending, (state) => {
        state.detailStatus = 'loading'
        state.error = null
      })
      .addCase(fetchBookById.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded'
        state.selectedBook = action.payload
      })
      .addCase(fetchBookById.rejected, (state, action) => {
        state.detailStatus = 'failed'
        state.error = action.payload as string
      })

    // createBook
    builder
      .addCase(createBook.pending, (state) => {
        state.mutationStatus = 'loading'
        state.error = null
      })
      .addCase(createBook.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.items.unshift(action.payload)
        if (state.pagination) state.pagination.totalCount += 1
      })
      .addCase(createBook.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.error = action.payload as string
      })

    // updateBook
    builder
      .addCase(updateBook.pending, (state) => {
        state.mutationStatus = 'loading'
        state.error = null
      })
      .addCase(updateBook.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        const idx = state.items.findIndex((b) => b.id === action.payload.id)
        if (idx !== -1) state.items[idx] = action.payload
        if (state.selectedBook?.id === action.payload.id) {
          state.selectedBook = action.payload
        }
      })
      .addCase(updateBook.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.error = action.payload as string
      })

    // deleteBook
    builder
      .addCase(deleteBook.pending, (state) => {
        state.mutationStatus = 'loading'
        state.error = null
      })
      .addCase(deleteBook.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded'
        state.items = state.items.filter((b) => b.id !== action.payload)
        if (state.selectedBook?.id === action.payload) {
          state.selectedBook = null
        }
        if (state.pagination) state.pagination.totalCount -= 1
      })
      .addCase(deleteBook.rejected, (state, action) => {
        state.mutationStatus = 'failed'
        state.error = action.payload as string
      })
  },
})

export const { clearSelectedBook, resetMutationStatus, _setItems } = booksSlice.actions
export const booksReducer = booksSlice.reducer
