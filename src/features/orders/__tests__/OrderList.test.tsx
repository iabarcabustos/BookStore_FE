import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { OrderList } from '../components/OrderList'
import { ordersReducer } from '../store/ordersSlice'
import { authReducer } from '../../auth/store/authSlice'
import { booksReducer } from '../../books/store/booksSlice'
import * as ordersApiModule from '../api/ordersApi'
import type { OrderSummary } from '../types'
import type { PagedResponse } from '../../../shared/types/api.types'

vi.mock('../api/ordersApi')

// ─── Fixtures ──────────────────────────────────────────────────────────────

const makeOrder = (overrides: Partial<OrderSummary> = {}): OrderSummary => ({
  orderId: 'o1',
  customerId: 'u1',
  status: 'Confirmed',
  totalAmount: 79.98,
  createdAt: '2024-01-15T10:00:00',
  updatedAt: '2024-01-15T10:01:00',
  ...overrides,
})

const twoOrders: OrderSummary[] = [
  makeOrder({ orderId: 'o1', totalAmount: 79.98 }),
  makeOrder({ orderId: 'o2', totalAmount: 39.99, status: 'Pending' }),
]

const makePaged = (
  items: OrderSummary[],
  extra: Partial<PagedResponse<OrderSummary>> = {},
): PagedResponse<OrderSummary> => ({
  items,
  page: 1,
  pageSize: 10,
  totalCount: items.length,
  totalPages: 1,
  ...extra,
})

// ─── Helpers ───────────────────────────────────────────────────────────────

interface RenderOptions {
  withUser?: boolean
}

function renderOrderList({ withUser = true }: RenderOptions = {}) {
  const store = configureStore({
    reducer: { auth: authReducer, books: booksReducer, orders: ordersReducer },
    preloadedState: withUser
      ? {
          auth: {
            user: { userId: 'u1', email: 'test@test.com', displayName: 'Test', roles: [] },
            accessToken: 'token',
            refreshToken: 'rt',
            tokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
            status: 'idle' as const,
            error: null,
          },
        }
      : undefined,
  })
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter>
          <OrderList />
        </MemoryRouter>
      </Provider>,
    ),
  }
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('OrderList', () => {
  beforeEach(() => vi.resetAllMocks())

  // ── Unauthenticated ────────────────────────────────────────────────────

  it('shows a sign-in prompt when no user is in state', () => {
    renderOrderList({ withUser: false })
    expect(screen.getByText(/sign in/i)).toBeInTheDocument()
  })

  // ── Loading state ──────────────────────────────────────────────────────

  it('shows a loading indicator while fetching', () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockReturnValue(new Promise(() => {}))
    renderOrderList()
    expect(screen.getByRole('status')).toHaveTextContent('Loading orders...')
  })

  // ── Success state ──────────────────────────────────────────────────────

  it('renders a card for each order returned', async () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(makePaged(twoOrders))
    renderOrderList()
    await screen.findByRole('button', { name: /order o1/i })
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('displays the total amount for each order', async () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(makePaged(twoOrders))
    renderOrderList()
    await screen.findByText('$79.98')
    expect(screen.getByText('$39.99')).toBeInTheDocument()
  })

  it('shows the correct status badge for each order', async () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(makePaged(twoOrders))
    renderOrderList()
    await screen.findByLabelText('Status: Confirmed')
    expect(screen.getByLabelText('Status: Pending')).toBeInTheDocument()
  })

  // ── Empty state ────────────────────────────────────────────────────────

  it('shows empty state when the server returns no orders', async () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(makePaged([]))
    renderOrderList()
    expect(await screen.findByText('No orders found.')).toBeInTheDocument()
  })

  // ── Error state ────────────────────────────────────────────────────────

  it('shows an error alert when the fetch fails', async () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockRejectedValue(new Error('Server error'))
    renderOrderList()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  // ── Pagination ─────────────────────────────────────────────────────────

  it('does not render pagination when there is only one page', async () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(makePaged(twoOrders))
    renderOrderList()
    await screen.findByText('$79.98')
    expect(screen.queryByLabelText('Pagination')).not.toBeInTheDocument()
  })

  it('renders pagination when totalPages > 1', async () => {
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(
      makePaged(twoOrders, { totalPages: 3, totalCount: 30 }),
    )
    renderOrderList()
    await screen.findByText('$79.98')
    expect(screen.getByLabelText('Pagination')).toBeInTheDocument()
    expect(screen.getByLabelText('Previous page')).toBeDisabled()
    expect(screen.getByLabelText('Next page')).not.toBeDisabled()
  })

  it('advances to the next page and re-fetches when Next is clicked', async () => {
    const user = userEvent.setup()
    vi.mocked(ordersApiModule.ordersApi.getByCustomer).mockResolvedValue(
      makePaged(twoOrders, { totalPages: 3, totalCount: 30 }),
    )
    renderOrderList()
    await screen.findByText('$79.98')
    await user.click(screen.getByLabelText('Next page'))
    expect(vi.mocked(ordersApiModule.ordersApi.getByCustomer)).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ page: 2 }),
    )
  })
})
