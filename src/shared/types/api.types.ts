export interface PagedResponse<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface ApiError {
  type: string
  title: string
  status: number
  detail: string
  errors?: Record<string, string[]>
}
