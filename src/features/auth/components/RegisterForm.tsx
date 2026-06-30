import { useState, useEffect } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import styles from './RegisterForm.module.css'

export function RegisterForm() {
  const navigate = useNavigate()
  const { register, status, error, isAuthenticated, clearError } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Clear stale error when this form unmounts.
  // clearError is stable (useCallback in useAuth), so no suppress needed.
  useEffect(() => {
    return () => { clearError() }
  }, [clearError])

  const isLoading = status === 'loading'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await register({ displayName: displayName.trim(), email: email.trim(), password }).unwrap()
      navigate('/books', { replace: true })
    } catch {
      // Rejection is already written to state.auth.error by the slice
    }
  }

  // Redirect during render if already authenticated.
  if (isAuthenticated) return <Navigate to="/books" replace />

  return (
    <form onSubmit={handleSubmit} aria-label="Register form" className={styles.form}>
      <h2 className={styles.heading}>Create account</h2>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor="reg-name" className={styles.label}>Display name</label>
        <input
          id="reg-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
          autoComplete="name"
          disabled={isLoading}
          className={styles.input}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="reg-email" className={styles.label}>Email</label>
        <input
          id="reg-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          disabled={isLoading}
          className={styles.input}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="reg-password" className={styles.label}>Password</label>
        <input
          id="reg-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
          disabled={isLoading}
          className={styles.input}
        />
        <small className={styles.hint}>
          Min 8 chars · uppercase · lowercase · digit · special character
        </small>
      </div>

      <button type="submit" disabled={isLoading} className={styles.submitBtn}>
        {isLoading ? 'Creating account...' : 'Create account'}
      </button>

      <p className={styles.footer}>
        Already have an account?{' '}
        <Link to="/login" className={styles.link}>Sign in</Link>
      </p>
    </form>
  )
}
