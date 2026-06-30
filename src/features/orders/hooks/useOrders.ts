import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import {
  fetchCustomerOrders,
  fetchOrderById,
  placeOrder,
  clearSelectedOrder,
  resetPlaceStatus,
} from '../store/ordersSlice'
import type { OrderLine } from '../types'

export function useOrders(customerId: string | undefined, page = 1, pageSize = 10) {
  const dispatch = useAppDispatch()
  const { summaries, pagination, listStatus, error } = useAppSelector((s) => s.orders)

  useEffect(() => {
    if (!customerId) return
    dispatch(fetchCustomerOrders({ customerId, page, pageSize }))
  }, [dispatch, customerId, page, pageSize])

  return { orders: summaries, pagination, status: listStatus, error }
}

export function useOrder(id: string) {
  const dispatch = useAppDispatch()
  const { selectedOrder, detailStatus, error } = useAppSelector((s) => s.orders)

  // Initial fetch
  useEffect(() => {
    dispatch(fetchOrderById(id))
    return () => {
      dispatch(clearSelectedOrder())
    }
  }, [dispatch, id])

  // Poll every 3 s while the order is still being processed asynchronously
  useEffect(() => {
    if (selectedOrder?.status !== 'Pending') return
    const timer = setInterval(() => {
      dispatch(fetchOrderById(id))
    }, 3000)
    return () => clearInterval(timer)
  }, [dispatch, id, selectedOrder?.status])

  return { order: selectedOrder, status: detailStatus, error }
}

export function useOrderActions() {
  const dispatch = useAppDispatch()
  const { placeStatus, error } = useAppSelector((s) => s.orders)
  const customerId = useAppSelector((s) => s.auth.user?.userId)

  return {
    placeStatus,
    error,
    submitOrder: (lines: OrderLine[]) => {
      if (!customerId) return
      return dispatch(placeOrder({ customerId, lines }))
    },
    resetStatus: () => dispatch(resetPlaceStatus()),
  }
}
