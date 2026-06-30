import { useState, useEffect } from 'react'
import { useNavigate, Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import styles from './LoginForm.module.css'

export function LoginForm() {
  const navigate = useNavigate()
  const { login, status, error, isAuthenticated, clearError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Clear stale error when this form unmounts (e.g. navigating away mid-flow).
  // clearError is stable (useCallback in useAuth), so no suppress needed.
  useEffect(() => {
    return () => { clearError() }
  }, [clearError])

  const isLoading = status === 'loading'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await login({ email: email.trim(), password }).unwrap()
      navigate('/books', { replace: true })
    } catch {
      // Rejection is already written to state.auth.error by the slice
    }
  }

  // Redirect during render if the session is already active (e.g. user typed
  // /login manually while logged in). This is not an event so it belongs here,
  // not in a useEffect.
  if (isAuthenticated) return <Navigate to="/books" replace />

  return (
    <form onSubmit={handleSubmit} aria-label="Login form" className={styles.form}>
      <h2 className={styles.heading}>Sign in</h2>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor="login-email" className={styles.label}>Email</label>
        <input
          id="login-email"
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
        <label htmlFor="login-password" className={styles.label}>Password</label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          disabled={isLoading}
          className={styles.input}
        />
      </div>

      <button type="submit" disabled={isLoading} className={styles.submitBtn}>
        {isLoading ? 'Signing in...' : 'Sign in'}
      </button>

      <p className={styles.footer}>
        No account?{' '}
        <Link to="/register" className={styles.link}>Register</Link>
      </p>
    </form>
  )
}
