import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookCard } from './BookCard'
import { useBooks } from '../hooks/useBooks'
import { useCart } from '../../cart/hooks/useCart'
import styles from './BookList.module.css'

export function BookList() {
  const [page, setPage] = useState(1)
  const navigate = useNavigate()
  const { books, pagination, status, error } = useBooks({ page, pageSize: 10 })
  const { addToCart } = useCart()

  if (status === 'idle' || status === 'loading') {
    return <p role="status">Loading books...</p>
  }

  if (status === 'failed') {
    return (
      <p role="alert" className={styles.error}>
        {error ?? 'Failed to load books.'}
      </p>
    )
  }

  if (books.length === 0) {
    return <p>No books found.</p>
  }

  return (
    <section aria-label="Books list">
      <div className={styles.grid}>
        {books.map((book) => (
          <BookCard
            key={book.id}
            book={book}
            onClick={(id) => navigate(`/books/${id}`)}
            onAddToCart={(b) => addToCart({ bookId: b.id, title: b.title, price: b.price })}
          />
        ))}
      </div>

      {pagination && pagination.totalPages > 1 && (
        <nav aria-label="Pagination" className={styles.pagination}>
          <button
            onClick={() => setPage((p) => p - 1)}
            disabled={page === 1}
            aria-label="Previous page"
          >
            ← Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page === pagination.totalPages}
            aria-label="Next page"
          >
            Next →
          </button>
        </nav>
      )}
    </section>
  )
}
