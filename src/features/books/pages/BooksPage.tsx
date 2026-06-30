import { BookList } from '../components/BookList'
import { CartPanel } from '../../cart/components/CartPanel'
import styles from './BooksPage.module.css'

export function BooksPage() {
  return (
    <div>
      <h1 className={styles.heading}>Books</h1>
      <div className={styles.layout}>
        <div className={styles.bookListArea}>
          <BookList />
        </div>
        <aside className={styles.cartArea}>
          <CartPanel />
        </aside>
      </div>
    </div>
  )
}
