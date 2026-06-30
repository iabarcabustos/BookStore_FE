import { useNavigate } from 'react-router-dom'
import { useCart } from '../hooks/useCart'
import { useOrderActions } from '../../orders/hooks/useOrders'
import styles from './CartPanel.module.css'

export function CartPanel() {
  const navigate = useNavigate()
  const { items, total, itemCount, removeFromCart, updateQuantity, clearCart } = useCart()
  const { submitOrder, placeStatus, error, resetStatus } = useOrderActions()

  const handlePlaceOrder = async () => {
    const lines = items.map((item) => ({ bookId: item.bookId, quantity: item.quantity }))
    const result = submitOrder(lines)
    if (!result) return
    try {
      const order = await result.unwrap()
      clearCart()
      resetStatus()
      navigate(`/orders/${order.orderId}`)
    } catch {
      // rejection already written to state.orders.error by the slice
    }
  }

  return (
    <div className={styles.panel}>
      <h2 className={styles.heading}>
        Cart
        {itemCount > 0 && <span className={styles.badge}>{itemCount}</span>}
      </h2>

      {items.length === 0 ? (
        <p className={styles.empty}>Your cart is empty.</p>
      ) : (
        <>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}

          <ul className={styles.items}>
            {items.map((item) => (
              <li key={item.bookId} className={styles.item}>
                <span className={styles.itemTitle}>{item.title}</span>
                <div className={styles.itemControls}>
                  <button
                    onClick={() =>
                      updateQuantity({ bookId: item.bookId, quantity: item.quantity - 1 })
                    }
                    aria-label="Decrease quantity"
                    className={styles.qtyBtn}
                  >
                    −
                  </button>
                  <span className={styles.qty}>{item.quantity}</span>
                  <button
                    onClick={() =>
                      updateQuantity({ bookId: item.bookId, quantity: item.quantity + 1 })
                    }
                    aria-label="Increase quantity"
                    className={styles.qtyBtn}
                  >
                    +
                  </button>
                  <button
                    onClick={() => removeFromCart(item.bookId)}
                    aria-label={`Remove ${item.title}`}
                    className={styles.removeBtn}
                  >
                    ✕
                  </button>
                </div>
                <span className={styles.itemPrice}>
                  ${(item.price * item.quantity).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>

          <div className={styles.total}>
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <button
            onClick={handlePlaceOrder}
            disabled={placeStatus === 'loading'}
            className={styles.placeOrderBtn}
          >
            {placeStatus === 'loading' ? 'Placing order...' : 'Place Order'}
          </button>
        </>
      )}
    </div>
  )
}
