import { configureStore } from '@reduxjs/toolkit'
import {
  ordersReducer,
  fetchCustomerOrders,
  fetchOrderById,
  placeOrder,
  clearSelectedOrder,
  resetPlaceStatus,
} from '../store/ordersSlice'
import * as ordersApiModule from '../api/ordersApi'
import type { Order, OrderSummary } from '../types'
import type { PagedResponse } from '../../../shared/types/api.types'

vi.mock('../api/ordersApi')

// ─── Fixtures ──────────────────────────────────────────────────────────────

const mockSummary: OrderSummary = {
  orderId: 'o1',
  customerId: 'u1',
  status: 'Confirmed',
  totalAmount: 79.98,
  createdAt: '2024-01-15T10:00:00',
  updatedAt: '2024-01-15T10:01:00',
}

const mockOrder: Order = {
  orderId: 'o1',
  customerId: 'u1',
  status: 'Confirmed',
  totalAmount: 79.98,
  failureReason: null,
  createdAt: '2024-01-15T10:00:00',
  updatedAt: '2024-01-15T10:01:00',
  items: [
    {
      orderItemId: 'oi1',
      bookId: 'b1',
      bookTitle: 'Clean Code',
      unitPrice: 39.99,
      quantity: 2,
    },
  ],
}

const mockPendingOrder: Order = {
  ...mockOrder,
  orderId: 'o2',
  status: 'Pending',
  failureReason: null,
}

const mockPagedSummaries: PagedResponse<OrderSummary> = {
  items: [mockSummary],
  page: 1,
  pageSize: 10,
  totalCount: 1,
  totalPages: 1,
}

function makeStore() {
  return configureStore({ reducer: { orders: ordersReducer } })
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('ordersSlice', () => {
  beforeEach(() => vi.resetAllMocks())

  // ── Initial state ──────────────────────────────────────────────────────

  describe('initial state', () => {
    it('starts with empty summaries and all statuses idle', () => {
      const { orders } = makeStore().getState()
      expect(orders.summaries).toEqual([])
      expect(orders.selectedOrder).toBeNull()
      expect(orders.pagination).toBeNull()
      expect(orders.listStatus).toBe('idle')
      expect(orders.detailStatus).toBe('idle')
      expect(orders.placeStatus).toBe('idle')
      expect(orders.error).toBeNull()
    })
  })

  // ── Synchronous reducers ───────────────────────────────────────────────

  describe('clearSelectedOrder', () => {
    it('resets selectedOrder and detailStatus to idle', () => {
      const store = makeStore()
      store.dispatch(fetchOrderById.fulfilled(mockOrder, '', 'o1'))
      store.dispatch(clearSelectedOrder())
      const { orders } = store.getState()
      expect(orders.selectedOrder).toBeNull()
      expect(orders.detailStatus).toBe('idle')
    })
  })

  describe('resetPlaceStatus', () => {
    it('resets placeStatus and clears error', () => {
      const store = makeStore()
      store.dispatch(
        placeOrder.rejected(new Error(), '', { customerId: 'u1', lines: [] }, 'Stock insufficient'),
      )
      store.dispatch(resetPlaceStatus())
      const { orders } = store.getState()
      expect(orders.placeStatus).toBe('idle')
      expect(orders.error).toBeNull()
    })
  })

  // ── fetchCustomerOrders ────────────────────────────────────────────────

  describe('fetchCustomerOrders', () => {
    it('sets listStatus to loading on pending', () => {
      const store = makeStore()
      store.dispatch(fetchCustomerOrders.pending('', { customerId: 'u1' }))
      expect(store.getState().orders.listStatus).toBe('loading')
    })

    it('populates summaries and pagination on success', async () => {
      vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(mockPagedSummaries)
      const store = makeStore()
      await store.dispatch(fetchCustomerOrders({ customerId: 'u1', page: 1, pageSize: 10 }))
      const { orders } = store.getState()
      expect(orders.listStatus).toBe('succeeded')
      expect(orders.summaries).toHaveLength(1)
      expect(orders.summaries[0].orderId).toBe('o1')
      expect(orders.pagination).toEqual({ page: 1, pageSize: 10, totalCount: 1, totalPages: 1 })
    })

    it('sets listStatus to failed and records error on rejection', async () => {
      vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockRejectedValue(new Error('Server error'))
      const store = makeStore()
      await store.dispatch(fetchCustomerOrders({ customerId: 'u1' }))
      const { orders } = store.getState()
      expect(orders.listStatus).toBe('failed')
      expect(orders.error).toBeTruthy()
    })
  })

  // ── fetchOrderById ─────────────────────────────────────────────────────

  describe('fetchOrderById', () => {
    it('sets selectedOrder and detailStatus to succeeded on success', async () => {
      vi.mocked(ordersApiModule.ordersApi.getById).mockResolvedValue(mockOrder)
      const store = makeStore()
      await store.dispatch(fetchOrderById('o1'))
      const { orders } = store.getState()
      expect(orders.detailStatus).toBe('succeeded')
      expect(orders.selectedOrder?.orderId).toBe('o1')
      expect(orders.selectedOrder?.items).toHaveLength(1)
    })

    it('sets detailStatus to failed on rejection', async () => {
      vi.mocked(ordersApiModule.ordersApi.getById).mockRejectedValue(new Error('Not found'))
      const store = makeStore()
      await store.dispatch(fetchOrderById('bad-id'))
      expect(store.getState().orders.detailStatus).toBe('failed')
    })

    it('syncs the matching summary when the full order is fetched', async () => {
      const updatedOrder: Order = { ...mockOrder, status: 'Confirmed' }
      vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue({
        ...mockPagedSummaries,
        items: [{ ...mockSummary, status: 'Pending' }],
      })
      vi.mocked(ordersApiModule.ordersApi.getById).mockResolvedValue(updatedOrder)
      const store = makeStore()
      await store.dispatch(fetchCustomerOrders({ customerId: 'u1' }))
      await store.dispatch(fetchOrderById('o1'))
      expect(store.getState().orders.summaries[0].status).toBe('Confirmed')
    })
  })

  // ── placeOrder ─────────────────────────────────────────────────────────

  describe('placeOrder', () => {
    it('sets placeStatus to loading on pending', () => {
      const store = makeStore()
      store.dispatch(placeOrder.pending('', { customerId: 'u1', lines: [{ bookId: 'b1', quantity: 1 }] }))
      expect(store.getState().orders.placeStatus).toBe('loading')
    })

    it('stores the order and prepends a summary on success', async () => {
      vi.mocked(ordersApiModule.ordersApi.place).mockResolvedValue(mockPendingOrder)
      const store = makeStore()
      await store.dispatch(placeOrder({ customerId: 'u1', lines: [{ bookId: 'b1', quantity: 1 }] }))
      const { orders } = store.getState()
      expect(orders.placeStatus).toBe('succeeded')
      expect(orders.selectedOrder?.orderId).toBe('o2')
      expect(orders.selectedOrder?.status).toBe('Pending')
      expect(orders.summaries[0].orderId).toBe('o2')
    })

    it('increments totalCount in pagination on success', async () => {
      vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(mockPagedSummaries)
      vi.mocked(ordersApiModule.ordersApi.place).mockResolvedValue(mockPendingOrder)
      const store = makeStore()
      await store.dispatch(fetchCustomerOrders({ customerId: 'u1' }))
      await store.dispatch(placeOrder({ customerId: 'u1', lines: [{ bookId: 'b1', quantity: 2 }] }))
      expect(store.getState().orders.pagination?.totalCount).toBe(2)
    })

    it('sets placeStatus to failed and records error on rejection', async () => {
      vi.mocked(ordersApiModule.ordersApi.place).mockRejectedValue(new Error('Insufficient stock'))
      const store = makeStore()
      await store.dispatch(placeOrder({ customerId: 'u1', lines: [{ bookId: 'b1', quantity: 999 }] }))
      const { orders } = store.getState()
      expect(orders.placeStatus).toBe('failed')
      expect(orders.error).toBeTruthy()
    })
  })
})
