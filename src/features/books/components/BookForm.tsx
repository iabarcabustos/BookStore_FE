import { useState } from 'react'
import { useBookMutations } from '../hooks/useBooks'
import type { Book, CreateBookRequest } from '../types'
import styles from './BookForm.module.css'

interface BookFormProps {
  book?: Book
  onSuccess?: () => void
  onCancel?: () => void
}

interface FormValues {
  title: string
  isbn: string
  genre: string
  authors: string
  price: string
  stockQuantity: string
  publishedDate: string
}

const emptyForm: FormValues = {
  title: '',
  isbn: '',
  genre: '',
  authors: '',
  price: '',
  stockQuantity: '',
  publishedDate: '',
}

function bookToFormValues(book: Book): FormValues {
  return {
    title: book.title,
    isbn: book.isbn,
    genre: book.genre,
    authors: book.authors.join(', '),
    price: String(book.price),
    stockQuantity: String(book.stockQuantity),
    publishedDate: book.publishedDate.split('T')[0],
  }
}

const FIELD_META: {
  key: keyof FormValues
  label: string
  type: string
  min?: string
  step?: string
  hint?: string
}[] = [
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'isbn', label: 'ISBN', type: 'text' },
  { key: 'genre', label: 'Genre', type: 'text' },
  { key: 'authors', label: 'Authors', type: 'text', hint: 'Separate multiple authors with commas' },
  { key: 'price', label: 'Price ($)', type: 'number', min: '0.01', step: '0.01' },
  { key: 'stockQuantity', label: 'Stock Quantity', type: 'number', min: '0' },
  { key: 'publishedDate', label: 'Published Date', type: 'date' },
]

export function BookForm({ book, onSuccess, onCancel }: BookFormProps) {
  const isEditing = !!book
  const { create, update, mutationStatus, error, resetStatus } = useBookMutations()
  const [values, setValues] = useState<FormValues>(book ? bookToFormValues(book) : emptyForm)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload: CreateBookRequest = {
      title: values.title.trim(),
      isbn: values.isbn.trim(),
      genre: values.genre.trim(),
      authors: values.authors
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      price: parseFloat(values.price),
      stockQuantity: parseInt(values.stockQuantity, 10),
      publishedDate: values.publishedDate,
    }
    try {
      if (isEditing) {
        await update(book.id, payload).unwrap()
      } else {
        await create(payload).unwrap()
      }
      resetStatus()
      onSuccess?.()
    } catch {
      // Rejection is already captured in state.books.error by the slice
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={isEditing ? 'Edit book form' : 'Create book form'}
      className={styles.form}
    >
      <h2 className={styles.heading}>{isEditing ? 'Edit Book' : 'Add New Book'}</h2>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      {FIELD_META.map(({ key, label, type, min, step, hint }) => (
        <div key={key} className={styles.field}>
          <label htmlFor={key} className={styles.label}>
            {label}
          </label>
          <input
            id={key}
            name={key}
            type={type}
            value={values[key]}
            onChange={handleChange}
            required
            min={min}
            step={step}
            className={styles.input}
          />
          {hint && <small className={styles.hint}>{hint}</small>}
        </div>
      ))}

      <div className={styles.actions}>
        <button
          type="submit"
          disabled={mutationStatus === 'loading'}
          className={styles.submitBtn}
        >
          {mutationStatus === 'loading' ? 'Saving...' : isEditing ? 'Update Book' : 'Create Book'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={styles.cancelBtn}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
