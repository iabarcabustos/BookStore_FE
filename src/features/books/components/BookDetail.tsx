import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useBook, useBookMutations } from '../hooks/useBooks'
import { BookForm } from './BookForm'
import { useAuth } from '../../auth/hooks/useAuth'
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import styles from './BookDetail.module.css'

export function BookDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { book, status, error } = useBook(id!)
  const { isAdmin } = useAuth()
  const { remove, mutationStatus } = useBookMutations()

  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  if (status === 'idle' || status === 'loading') {
    return <p role="status">Loading book...</p>
  }

  if (status === 'failed') {
    return (
      <p role="alert" className={styles.error}>
        {error ?? 'Book not found.'}
      </p>
    )
  }

  if (!book) return null

  const handleDelete = async () => {
    await remove(book.id)
    navigate('/books')
  }

  return (
    <article className={styles.container}>
      <div className={styles.headerRow}>
        <button onClick={() => navigate(-1)} className={styles.backBtn}>
          ← Back
        </button>

        {isAdmin && !editing && (
          <div className={styles.adminActions}>
            <button onClick={() => setEditing(true)} className={styles.editBtn}>
              Edit Book
            </button>
            <button
              onClick={() => setConfirmingDelete(true)}
              className={styles.deleteBtn}
            >
              Delete Book
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <BookForm
          book={book}
          onSuccess={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <h1 className={styles.heading}>{book.title}</h1>
          <dl className={styles.meta}>
            {(
              [
                ['ISBN', book.isbn],
                ['Genre', book.genre],
                ['Authors', book.authors.join(', ')],
                ['Price', `$${book.price.toFixed(2)}`],
                ['Stock', String(book.stockQuantity)],
                ['Published', new Date(book.publishedDate).toLocaleDateString()],
              ] as [string, string][]
            ).map(([label, value]) => (
              <div key={label} className={styles.row}>
                <dt className={styles.term}>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete Book"
          message={`Are you sure you want to permanently delete "${book.title}"? This action cannot be undone.`}
          confirmLabel="Delete permanently"
          loading={mutationStatus === 'loading'}
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </article>
  )
}
