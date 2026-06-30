import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { ordersApi } from '../api/ordersApi'
import { extractApiError } from '../../../shared/utils/apiClient'
import type {
  Order,
  OrderSummary,
  PlaceOrderRequest,
  GetCustomerOrdersParams,
} from '../types'
import type { PagedResponse } from '../../../shared/types/api.types'

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface Pagination {
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface OrdersState {
  summaries: OrderSummary[]
  selectedOrder: Order | null
  pagination: Pagination | null
  listStatus: RequestStatus
  detailStatus: RequestStatus
  placeStatus: RequestStatus
  error: string | null
}

const initialState: OrdersState = {
  summaries: [],
  selectedOrder: null,
  pagination: null,
  listStatus: 'idle',
  detailStatus: 'idle',
  placeStatus: 'idle',
  error: null,
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function toSummary(order: Order): OrderSummary {
  return {
    orderId: order.orderId,
    customerId: order.customerId,
    status: order.status,
    totalAmount: order.totalAmount,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  }
}

// ─── Thunks ────────────────────────────────────────────────────────────────

export const fetchCustomerOrders = createAsyncThunk<
  PagedResponse<OrderSummary>,
  GetCustomerOrdersParams
>('orders/fetchByCustomer', async ({ customerId, page, pageSize }, { rejectWithValue }) => {
  try {
    return await ordersApi.getByCustomer(customerId, { page, pageSize })
  } catch (err) {
    return rejectWithValue(extractApiError(err))
  }
})

export const fetchOrderById = createAsyncThunk<Order, string>(
  'orders/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await ordersApi.getById(id)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

export const placeOrder = createAsyncThunk<Order, PlaceOrderRequest>(
  'orders/place',
  async (payload, { rejectWithValue }) => {
    try {
      // Backend returns 202 Accepted — the order starts as Pending and
      // transitions asynchronously via the message broker.
      return await ordersApi.place(payload)
    } catch (err) {
      return rejectWithValue(extractApiError(err))
    }
  },
)

// ─── Slice ─────────────────────────────────────────────────────────────────

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearSelectedOrder(state) {
      state.selectedOrder = null
      state.detailStatus = 'idle'
    },
    resetPlaceStatus(state) {
      state.placeStatus = 'idle'
      state.error = null
    },
  },
  extraReducers: (builder) => {
    // ── fetchCustomerOrders ────────────────────────────────────────────
    builder
      .addCase(fetchCustomerOrders.pending, (state) => {
        state.listStatus = 'loading'
        state.error = null
      })
      .addCase(fetchCustomerOrders.fulfilled, (state, action) => {
        state.listStatus = 'succeeded'
        state.summaries = action.payload.items
        state.pagination = {
          page: action.payload.page,
          pageSize: action.payload.pageSize,
          totalCount: action.payload.totalCount,
          totalPages: action.payload.totalPages,
        }
      })
      .addCase(fetchCustomerOrders.rejected, (state, action) => {
        state.listStatus = 'failed'
        state.error = action.payload as string
      })

    // ── fetchOrderById ─────────────────────────────────────────────────
    builder
      .addCase(fetchOrderById.pending, (state) => {
        state.detailStatus = 'loading'
        state.error = null
      })
      .addCase(fetchOrderById.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded'
        state.selectedOrder = action.payload
        // Keep the summary list in sync (important when polling a pending order)
        const idx = state.summaries.findIndex((s) => s.orderId === action.payload.orderId)
        if (idx !== -1) state.summaries[idx] = toSummary(action.payload)
      })
      .addCase(fetchOrderById.rejected, (state, action) => {
        state.detailStatus = 'failed'
        state.error = action.payload as string
      })

    // ── placeOrder ─────────────────────────────────────────────────────
    builder
      .addCase(placeOrder.pending, (state) => {
        state.placeStatus = 'loading'
        state.error = null
      })
      .addCase(placeOrder.fulfilled, (state, action) => {
        state.placeStatus = 'succeeded'
        state.selectedOrder = action.payload
        // Prepend a summary so the list view reflects the new order immediately
        state.summaries.unshift(toSummary(action.payload))
        if (state.pagination) state.pagination.totalCount += 1
      })
      .addCase(placeOrder.rejected, (state, action) => {
        state.placeStatus = 'failed'
        state.error = action.payload as string
      })
  },
})

export const { clearSelectedOrder, resetPlaceStatus } = ordersSlice.actions
export const ordersReducer = ordersSlice.reducer
