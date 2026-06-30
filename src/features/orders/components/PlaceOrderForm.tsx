import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useOrderActions } from '../hooks/useOrders'
import type { OrderLine } from '../types'
import styles from './PlaceOrderForm.module.css'

interface LineState {
  bookId: string
  quantity: string
}

const emptyLine = (): LineState => ({ bookId: '', quantity: '1' })

export function PlaceOrderForm() {
  const navigate = useNavigate()
  const { submitOrder, placeStatus, error, resetStatus } = useOrderActions()
  const [lines, setLines] = useState<LineState[]>([emptyLine()])

  const updateLine = (index: number, field: keyof LineState, value: string) => {
    setLines((prev) =>
      prev.map((line, i) => (i === index ? { ...line, [field]: value } : line)),
    )
  }

  const addLine = () => setLines((prev) => [...prev, emptyLine()])

  const removeLine = (index: number) =>
    setLines((prev) => prev.filter((_, i) => i !== index))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const orderLines: OrderLine[] = lines
      .map((l) => ({ bookId: l.bookId.trim(), quantity: parseInt(l.quantity, 10) }))
      .filter((l) => l.bookId && l.quantity > 0)
    if (orderLines.length === 0) return

    const result = submitOrder(orderLines)
    if (!result) return // no customerId — should not happen behind ProtectedRoute
    try {
      const order = await result.unwrap()
      resetStatus()
      navigate(`/orders/${order.orderId}`)
    } catch {
      // Rejection is already written to state.orders.error by the slice
    }
  }

  const isLoading = placeStatus === 'loading'

  return (
    <form onSubmit={handleSubmit} aria-label="Place order form" className={styles.form}>
      <h2 className={styles.heading}>Place Order</h2>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <div className={styles.lines}>
        {lines.map((line, idx) => (
          <div key={idx} className={styles.line}>
            <input
              type="text"
              placeholder="Book ID (UUID)"
              value={line.bookId}
              onChange={(e) => updateLine(idx, 'bookId', e.target.value)}
              required
              aria-label={`Book ID for line ${idx + 1}`}
              className={styles.bookIdInput}
            />
            <input
              type="number"
              min="1"
              value={line.quantity}
              onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
              required
              aria-label={`Quantity for line ${idx + 1}`}
              className={styles.quantityInput}
            />
            {lines.length > 1 && (
              <button
                type="button"
                onClick={() => removeLine(idx)}
                aria-label={`Remove line ${idx + 1}`}
                className={styles.removeBtn}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>

      <button type="button" onClick={addLine} className={styles.addBtn}>
        + Add item
      </button>

      <button type="submit" disabled={isLoading} className={styles.submitBtn}>
        {isLoading ? 'Placing order...' : 'Place order'}
      </button>
    </form>
  )
}
