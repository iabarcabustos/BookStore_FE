import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { CartItem, AddToCartPayload } from '../types'

interface CartState {
  items: CartItem[]
}

const initialState: CartState = {
  items: [],
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<AddToCartPayload>) {
      const existing = state.items.find((i) => i.bookId === action.payload.bookId)
      if (existing) {
        existing.quantity += 1
      } else {
        state.items.push({ ...action.payload, quantity: 1 })
      }
    },
    removeFromCart(state, action: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.bookId !== action.payload)
    },
    updateQuantity(state, action: PayloadAction<{ bookId: string; quantity: number }>) {
      const { bookId, quantity } = action.payload
      if (quantity <= 0) {
        state.items = state.items.filter((i) => i.bookId !== bookId)
      } else {
        const item = state.items.find((i) => i.bookId === bookId)
        if (item) item.quantity = quantity
      }
    },
    clearCart(state) {
      state.items = []
    },
  },
})

export const { addToCart, removeFromCart, updateQuantity, clearCart } = cartSlice.actions
export const cartReducer = cartSlice.reducer
