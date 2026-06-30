import { OrderStatusBadge } from './OrderStatusBadge'
import type { OrderSummary } from '../types'
import styles from './OrderCard.module.css'

interface OrderCardProps {
  order: OrderSummary
  onClick?: (id: string) => void
}

export function OrderCard({ order, onClick }: OrderCardProps) {
  const isClickable = !!onClick
  const shortId = order.orderId.slice(0, 8).toUpperCase()
  const date = new Date(order.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  return (
    <article
      onClick={() => onClick?.(order.orderId)}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={`Order ${shortId}`}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ')) onClick?.(order.orderId)
      }}
      className={`${styles.card} ${isClickable ? styles.clickable : ''}`}
    >
      <div className={styles.header}>
        <span className={styles.orderId}>#{shortId}</span>
        <OrderStatusBadge status={order.status} />
      </div>

      <p className={styles.amount}>${order.totalAmount.toFixed(2)}</p>

      <p className={styles.date}>{date}</p>
    </article>
  )
}
