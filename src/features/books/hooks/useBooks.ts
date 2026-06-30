import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import {
  fetchBooks,
  fetchBookById,
  createBook,
  updateBook,
  deleteBook,
  clearSelectedBook,
  resetMutationStatus,
} from '../store/booksSlice'
import type { CreateBookRequest, UpdateBookRequest, GetBooksParams } from '../types'

export function useBooks({ page = 1, pageSize = 10 }: GetBooksParams = {}) {
  const dispatch = useAppDispatch()
  const { items, pagination, listStatus, error } = useAppSelector((s) => s.books)

  useEffect(() => {
    dispatch(fetchBooks({ page, pageSize }))
  }, [dispatch, page, pageSize])

  return { books: items, pagination, status: listStatus, error }
}

export function useBook(id: string) {
  const dispatch = useAppDispatch()
  const { selectedBook, detailStatus, error } = useAppSelector((s) => s.books)

  useEffect(() => {
    dispatch(fetchBookById(id))
    return () => {
      dispatch(clearSelectedBook())
    }
  }, [dispatch, id])

  return { book: selectedBook, status: detailStatus, error }
}

export function useBookMutations() {
  const dispatch = useAppDispatch()
  const { mutationStatus, error } = useAppSelector((s) => s.books)

  return {
    mutationStatus,
    error,
    create: (data: CreateBookRequest) => dispatch(createBook(data)),
    update: (id: string, data: UpdateBookRequest) => dispatch(updateBook({ id, data })),
    remove: (id: string) => dispatch(deleteBook(id)),
    resetStatus: () => dispatch(resetMutationStatus()),
  }
}
