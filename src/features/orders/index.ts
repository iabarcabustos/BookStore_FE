// Components
export { OrderStatusBadge } from './components/OrderStatusBadge'
export { OrderCard } from './components/OrderCard'
export { OrderList } from './components/OrderList'
export { OrderDetail } from './components/OrderDetail'
export { PlaceOrderForm } from './components/PlaceOrderForm'

// Pages
export { OrdersPage } from './pages/OrdersPage'
export { OrderDetailPage } from './pages/OrderDetailPage'

// Store
export { ordersReducer } from './store/ordersSlice'
export {
  fetchCustomerOrders,
  fetchOrderById,
  placeOrder,
  clearSelectedOrder,
  resetPlaceStatus,
} from './store/ordersSlice'

// Hooks
export { useOrders, useOrder, useOrderActions } from './hooks/useOrders'

// Types
export type {
  OrderStatus,
  OrderLine,
  OrderItem,
  Order,
  OrderSummary,
  PlaceOrderRequest,
  GetCustomerOrdersParams,
} from './types'
