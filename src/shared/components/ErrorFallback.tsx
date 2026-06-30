import { useNavigate } from 'react-router-dom'
import type { FallbackProps } from 'react-error-boundary'
import styles from './ErrorFallback.module.css'

export function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  const navigate = useNavigate()

  const goHome = () => {
    resetErrorBoundary()
    navigate('/')
  }

  return (
    <div role="alert" className={styles.container}>
      <h2 className={styles.heading}>Something went wrong</h2>
      <p className={styles.message}>{error.message}</p>
      <div className={styles.actions}>
        <button onClick={resetErrorBoundary} className={styles.retryBtn}>Try again</button>
        <button onClick={goHome} className={styles.homeBtn}>Go home</button>
      </div>
    </div>
  )
}
