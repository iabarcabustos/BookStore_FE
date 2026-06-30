import type { Book } from '../types'
import styles from './BookCard.module.css'

interface BookCardProps {
  book: Book
  onClick?: (id: string) => void
  onAddToCart?: (book: Book) => void
}

export function BookCard({ book, onClick, onAddToCart }: BookCardProps) {
  const isClickable = !!onClick
  const hasActions = !!onAddToCart

  return (
    <article
      onClick={() => onClick?.(book.id)}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={`Book: ${book.title}`}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
          onClick?.(book.id)
        }
      }}
      className={`${styles.card} ${isClickable ? styles.clickable : ''}`}
    >
      <h3 className={styles.title}>{book.title}</h3>
      <p className={styles.authors}>{book.authors.join(', ')}</p>
      <p className={styles.genre}>{book.genre}</p>
      <div className={styles.footer}>
        <span className={styles.price}>${book.price.toFixed(2)}</span>
        <span className={book.stockQuantity > 0 ? styles.inStock : styles.outOfStock}>
          {book.stockQuantity > 0 ? `${book.stockQuantity} in stock` : 'Out of stock'}
        </span>
      </div>

      {hasActions && (
        <div className={styles.actions}>
          {onAddToCart && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onAddToCart(book)
              }}
              disabled={book.stockQuantity === 0}
              aria-label={`Add ${book.title} to cart`}
              className={styles.addToCartBtn}
            >
              Add to Cart
            </button>
          )}
        </div>
      )}
    </article>
  )
}
