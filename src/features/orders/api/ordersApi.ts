import { apiClient } from '../../../shared/utils/apiClient'
import type { PagedResponse } from '../../../shared/types/api.types'
import type { Order, OrderSummary, PlaceOrderRequest } from '../types'

const BASE = '/api/orders'

export const ordersApi = {
  place: (payload: PlaceOrderRequest) =>
    apiClient.post<Order>(BASE, payload).then((r) => r.data),

  getById: (id: string) =>
    apiClient.get<Order>(`${BASE}/${id}`).then((r) => r.data),

  getByCustomer: (
    customerId: string,
    params: { page?: number; pageSize?: number } = {},
  ) =>
    apiClient
      .get<PagedResponse<OrderSummary>>(`${BASE}/customer/${customerId}`, { params })
      .then((r) => r.data),
}
