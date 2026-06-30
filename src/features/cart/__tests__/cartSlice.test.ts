import { configureStore } from '@reduxjs/toolkit'
import {
  cartReducer,
  addToCart,
  removeFromCart,
  updateQuantity,
  clearCart,
} from '../store/cartSlice'
import type { AddToCartPayload } from '../types'

const makePayload = (overrides: Partial<AddToCartPayload> = {}): AddToCartPayload => ({
  bookId: 'b1',
  title: 'Clean Code',
  price: 39.99,
  ...overrides,
})

function makeStore() {
  return configureStore({ reducer: { cart: cartReducer } })
}

describe('cartSlice', () => {
  // ── Initial state ──────────────────────────────────────────────────────

  describe('initial state', () => {
    it('starts with an empty items array', () => {
      const { cart } = makeStore().getState()
      expect(cart.items).toEqual([])
    })
  })

  // ── addToCart ──────────────────────────────────────────────────────────

  describe('addToCart', () => {
    it('adds a new item with quantity 1 when the book is not in the cart', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload()))
      const { items } = store.getState().cart
      expect(items).toHaveLength(1)
      expect(items[0].bookId).toBe('b1')
      expect(items[0].quantity).toBe(1)
    })

    it('increments quantity instead of duplicating when the same bookId is dispatched twice', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload()))
      store.dispatch(addToCart(makePayload()))
      const { items } = store.getState().cart
      expect(items).toHaveLength(1)
      expect(items[0].quantity).toBe(2)
    })

    it('adds distinct items independently when different bookIds are dispatched', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload({ bookId: 'b1' })))
      store.dispatch(addToCart(makePayload({ bookId: 'b2', title: 'Refactoring' })))
      expect(store.getState().cart.items).toHaveLength(2)
    })

    it('preserves title and price from the payload', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload({ title: 'Clean Code', price: 39.99 })))
      const item = store.getState().cart.items[0]
      expect(item.title).toBe('Clean Code')
      expect(item.price).toBe(39.99)
    })
  })

  // ── removeFromCart ─────────────────────────────────────────────────────

  describe('removeFromCart', () => {
    it('removes the item with the given bookId', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload({ bookId: 'b1' })))
      store.dispatch(addToCart(makePayload({ bookId: 'b2', title: 'Refactoring' })))
      store.dispatch(removeFromCart('b1'))
      const { items } = store.getState().cart
      expect(items).toHaveLength(1)
      expect(items[0].bookId).toBe('b2')
    })

    it('is a no-op when the bookId is not in the cart', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload()))
      store.dispatch(removeFromCart('not-in-cart'))
      expect(store.getState().cart.items).toHaveLength(1)
    })
  })

  // ── updateQuantity ─────────────────────────────────────────────────────

  describe('updateQuantity', () => {
    it('updates the quantity of the matching item', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload()))
      store.dispatch(updateQuantity({ bookId: 'b1', quantity: 5 }))
      expect(store.getState().cart.items[0].quantity).toBe(5)
    })

    it('removes the item when quantity is set to 0', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload()))
      store.dispatch(updateQuantity({ bookId: 'b1', quantity: 0 }))
      expect(store.getState().cart.items).toHaveLength(0)
    })

    it('removes the item when quantity is negative', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload()))
      store.dispatch(updateQuantity({ bookId: 'b1', quantity: -1 }))
      expect(store.getState().cart.items).toHaveLength(0)
    })

    it('does not affect other items in the cart when one is updated', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload({ bookId: 'b1' })))
      store.dispatch(addToCart(makePayload({ bookId: 'b2', title: 'Refactoring' })))
      store.dispatch(updateQuantity({ bookId: 'b1', quantity: 3 }))
      const { items } = store.getState().cart
      expect(items.find((i) => i.bookId === 'b2')?.quantity).toBe(1)
    })
  })

  // ── clearCart ──────────────────────────────────────────────────────────

  describe('clearCart', () => {
    it('empties all items from the cart', () => {
      const store = makeStore()
      store.dispatch(addToCart(makePayload({ bookId: 'b1' })))
      store.dispatch(addToCart(makePayload({ bookId: 'b2', title: 'Refactoring' })))
      store.dispatch(clearCart())
      expect(store.getState().cart.items).toHaveLength(0)
    })

    it('is a no-op on an already empty cart', () => {
      const store = makeStore()
      store.dispatch(clearCart())
      expect(store.getState().cart.items).toHaveLength(0)
    })
  })
})
