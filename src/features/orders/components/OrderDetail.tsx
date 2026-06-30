import { useParams, useNavigate } from 'react-router-dom'
import { useOrder } from '../hooks/useOrders'
import { OrderStatusBadge } from './OrderStatusBadge'
import styles from './OrderDetail.module.css'

export function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { order, status, error } = useOrder(id!)

  if (status === 'idle' || status === 'loading') {
    return <p role="status">Loading order...</p>
  }

  if (status === 'failed') {
    return (
      <p role="alert" className={styles.error}>
        {error ?? 'Order not found.'}
      </p>
    )
  }

  if (!order) return null

  const shortId = order.orderId.slice(0, 8).toUpperCase()

  return (
    <article className={styles.container}>
      <button onClick={() => navigate(-1)} className={styles.backBtn}>
        ← Back
      </button>

      <div className={styles.header}>
        <h1 className={styles.heading}>Order #{shortId}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      {order.status === 'Failed' && order.failureReason && (
        <p role="alert" className={styles.failureAlert}>
          {order.failureReason}
        </p>
      )}

      {order.status === 'Pending' && (
        <p className={styles.pendingNotice}>
          Your order is being processed. This page updates automatically.
        </p>
      )}

      <dl className={styles.meta}>
        {(
          [
            ['Placed', new Date(order.createdAt).toLocaleString()],
            ['Updated', new Date(order.updatedAt).toLocaleString()],
            ['Total', `$${order.totalAmount.toFixed(2)}`],
          ] as [string, string][]
        ).map(([label, value]) => (
          <div key={label} className={styles.row}>
            <dt className={styles.term}>{label}</dt>
            <dd className={styles.value}>{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className={styles.sectionTitle}>Items</h2>
      <table className={styles.table} aria-label="Order items">
        <thead>
          <tr>
            <th>Book</th>
            <th>Unit price</th>
            <th>Qty</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.orderItemId}>
              <td>{item.bookTitle}</td>
              <td>${item.unitPrice.toFixed(2)}</td>
              <td>{item.quantity}</td>
              <td>${(item.unitPrice * item.quantity).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Total</td>
            <td>${order.totalAmount.toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>
    </article>
  )
}
