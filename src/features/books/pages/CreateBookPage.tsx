import { useNavigate } from 'react-router-dom'
import { BookForm } from '../components/BookForm'
import styles from './CreateBookPage.module.css'

export function CreateBookPage() {
  const navigate = useNavigate()

  return (
    <div className={styles.container}>
      <BookForm
        onSuccess={() => navigate('/books')}
        onCancel={() => navigate('/books')}
      />
    </div>
  )
}
