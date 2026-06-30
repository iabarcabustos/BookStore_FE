import { Routes, Route, Navigate } from 'react-router-dom'
import { ErrorBoundary } from 'react-error-boundary'
import { BooksPage, BookDetailPage, CreateBookPage } from './features/books'
import { LoginPage, RegisterPage, ProtectedRoute } from './features/auth'
import { OrdersPage, OrderDetailPage } from './features/orders'
import { ErrorFallback } from './shared/components/ErrorFallback'
import { Header } from './shared/components/Header'
import styles from './App.module.css'

function App() {
  return (
    <div className={styles.shell}>
      <Header />
      <Routes>
        <Route
          path="/login"
          element={
            <ErrorBoundary FallbackComponent={ErrorFallback}>
              <LoginPage />
            </ErrorBoundary>
          }
        />
        <Route
          path="/register"
          element={
            <ErrorBoundary FallbackComponent={ErrorFallback}>
              <RegisterPage />
            </ErrorBoundary>
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route
            path="/books"
            element={
              <ErrorBoundary FallbackComponent={ErrorFallback}>
                <BooksPage />
              </ErrorBoundary>
            }
          />
          <Route element={<ProtectedRoute requireAdmin />}>
            <Route
              path="/books/new"
              element={
                <ErrorBoundary FallbackComponent={ErrorFallback}>
                  <CreateBookPage />
                </ErrorBoundary>
              }
            />
          </Route>
          <Route
            path="/books/:id"
            element={
              <ErrorBoundary FallbackComponent={ErrorFallback}>
                <BookDetailPage />
              </ErrorBoundary>
            }
          />
          <Route
            path="/orders"
            element={
              <ErrorBoundary FallbackComponent={ErrorFallback}>
                <OrdersPage />
              </ErrorBoundary>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ErrorBoundary FallbackComponent={ErrorFallback}>
                <OrderDetailPage />
              </ErrorBoundary>
            }
          />
        </Route>

        <Route path="/" element={<Navigate to="/books" replace />} />
      </Routes>
    </div>
  )
}

export default App
