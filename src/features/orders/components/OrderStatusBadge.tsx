import type { OrderStatus } from '../types'
import styles from './OrderStatusBadge.module.css'

interface OrderStatusBadgeProps {
  status: OrderStatus
}

const STATUS_CLASS: Record<OrderStatus, string> = {
  Pending: styles.pending,
  Confirmed: styles.confirmed,
  Failed: styles.failed,
}

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  return (
    <span
      aria-label={`Status: ${status}`}
      className={`${styles.badge} ${STATUS_CLASS[status]}`}
    >
      {status}
    </span>
  )
}
