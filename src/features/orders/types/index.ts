export type OrderStatus = 'Pending' | 'Confirmed' | 'Failed'

export interface OrderLine {
  bookId: string
  quantity: number
}

export interface OrderItem {
  orderItemId: string
  bookId: string
  bookTitle: string
  unitPrice: number
  quantity: number
}

// Full order with items — returned by GET /api/orders/{id} and POST /api/orders (202)
export interface Order {
  orderId: string
  customerId: string
  status: OrderStatus
  totalAmount: number
  failureReason: string | null
  createdAt: string
  updatedAt: string
  items: OrderItem[]
}

// Lightweight summary — returned by GET /api/orders/customer/{customerId}
export interface OrderSummary {
  orderId: string
  customerId: string
  status: OrderStatus
  totalAmount: number
  failureReason: string | null
  createdAt: string
  updatedAt: string
}

export interface PlaceOrderRequest {
  customerId: string
  lines: OrderLine[]
}

export interface GetCustomerOrdersParams {
  customerId: string
  page?: number
  pageSize?: number
}
