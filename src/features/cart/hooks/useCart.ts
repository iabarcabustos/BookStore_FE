import { useCallback } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { addToCart, removeFromCart, updateQuantity, clearCart } from '../store/cartSlice'
import type { AddToCartPayload } from '../types'

export function useCart() {
  const dispatch = useAppDispatch()
  const items = useAppSelector((s) => s.cart.items)

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  const add = useCallback(
    (payload: AddToCartPayload) => dispatch(addToCart(payload)),
    [dispatch],
  )
  const remove = useCallback(
    (bookId: string) => dispatch(removeFromCart(bookId)),
    [dispatch],
  )
  const update = useCallback(
    (payload: { bookId: string; quantity: number }) => dispatch(updateQuantity(payload)),
    [dispatch],
  )
  const clear = useCallback(() => dispatch(clearCart()), [dispatch])

  return {
    items,
    total,
    itemCount,
    addToCart: add,
    removeFromCart: remove,
    updateQuantity: update,
    clearCart: clear,
  }
}
