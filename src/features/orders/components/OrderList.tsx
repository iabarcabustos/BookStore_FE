import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../../../app/hooks'
import { useOrders } from '../hooks/useOrders'
import { OrderCard } from './OrderCard'
import styles from './OrderList.module.css'

export function OrderList() {
  const [page, setPage] = useState(1)
  const navigate = useNavigate()
  const customerId = useAppSelector((s) => s.auth.user?.userId)
  const { orders, pagination, status, error } = useOrders(customerId, page, 10)

  if (!customerId) {
    return <p>Please sign in to view your orders.</p>
  }

  if (status === 'idle' || status === 'loading') {
    return <p role="status">Loading orders...</p>
  }

  if (status === 'failed') {
    return (
      <p role="alert" className={styles.error}>
        {error ?? 'Failed to load orders.'}
      </p>
    )
  }

  if (orders.length === 0) {
    return <p>No orders found.</p>
  }

  return (
    <section aria-label="Orders list">
      <div className={styles.grid}>
        {orders.map((order) => (
          <OrderCard
            key={order.orderId}
            order={order}
            onClick={(id) => navigate(`/orders/${id}`)}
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
