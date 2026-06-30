import { configureStore } from '@reduxjs/toolkit'
import { authReducer } from '../features/auth/store/authSlice'
import { booksReducer } from '../features/books/store/booksSlice'
import { ordersReducer } from '../features/orders/store/ordersSlice'
import { cartReducer } from '../features/cart/store/cartSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    books: booksReducer,
    orders: ordersReducer,
    cart: cartReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
