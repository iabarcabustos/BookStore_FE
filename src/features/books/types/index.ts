export interface Book {
  id: string
  title: string
  isbn: string
  price: number
  stockQuantity: number
  publishedDate: string
  createdAt: string
  updatedAt: string
  genre: string
  authors: string[]
}

export interface CreateBookRequest {
  title: string
  isbn: string
  genre: string
  authors: string[]
  price: number
  stockQuantity: number
  publishedDate: string
}

export interface UpdateBookRequest {
  title: string
  isbn: string
  genre: string
  authors: string[]
  price: number
  stockQuantity: number
  publishedDate: string
}

export interface GetBooksParams {
  page?: number
  pageSize?: number
}
