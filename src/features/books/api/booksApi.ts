import { apiClient } from '../../../shared/utils/apiClient'
import type { PagedResponse } from '../../../shared/types/api.types'
import type { Book, CreateBookRequest, UpdateBookRequest, GetBooksParams } from '../types'

const BASE = '/api/books'

export const booksApi = {
  getAll: (params: GetBooksParams = {}) =>
    apiClient.get<PagedResponse<Book>>(BASE, { params }).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Book>(`${BASE}/${id}`).then((r) => r.data),

  create: (payload: CreateBookRequest) =>
    apiClient.post<Book>(BASE, payload).then((r) => r.data),

  update: (id: string, payload: UpdateBookRequest) =>
    apiClient.put<Book>(`${BASE}/${id}`, payload).then((r) => r.data),

  remove: (id: string) =>
    apiClient.delete(`${BASE}/${id}`).then((r) => r.data),
}
