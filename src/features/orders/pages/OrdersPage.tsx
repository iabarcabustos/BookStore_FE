import { OrderList } from '../components/OrderList'
import styles from './OrdersPage.module.css'

export function OrdersPage() {
  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.heading}>My Orders</h1>
      </div>

      <OrderList />
    </div>
  )
}
