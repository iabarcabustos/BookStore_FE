import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { OrderDetail } from '../components/OrderDetail'
import { useOrder } from '../hooks/useOrders'
import type { Order } from '../types'

vi.mock('../hooks/useOrders', () => ({
  useOrder: vi.fn(),
}))

// ─── Fixtures ──────────────────────────────────────────────────────────────

const mockOrder: Order = {
  orderId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  customerId: 'u1',
  status: 'Confirmed',
  totalAmount: 109.97,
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
    {
      orderItemId: 'oi2',
      bookId: 'b2',
      bookTitle: 'Refactoring',
      unitPrice: 29.99,
      quantity: 1,
    },
  ],
}

// ─── Render helper ─────────────────────────────────────────────────────────

function renderOrderDetail() {
  return render(
    <MemoryRouter initialEntries={['/orders/a1b2c3d4-e5f6-7890-abcd-ef1234567890']}>
      <Routes>
        <Route path="/orders/:id" element={<OrderDetail />} />
      </Routes>
    </MemoryRouter>,
  )
}

// ─── Setup ─────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.mocked(useOrder).mockReturnValue({ order: mockOrder, status: 'succeeded', error: null })
})

afterEach(() => {
  vi.resetAllMocks()
})

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('OrderDetail', () => {
  // ── Loading / error states ─────────────────────────────────────────────

  it('shows a loading indicator when status is loading', () => {
    vi.mocked(useOrder).mockReturnValue({ order: null, status: 'loading', error: null })
    renderOrderDetail()
    expect(screen.getByRole('status')).toHaveTextContent('Loading order...')
  })

  it('shows an error alert when status is failed', () => {
    vi.mocked(useOrder).mockReturnValue({ order: null, status: 'failed', error: 'Not found' })
    renderOrderDetail()
    expect(screen.getByRole('alert')).toHaveTextContent('Not found')
  })

  // ── Order header ───────────────────────────────────────────────────────

  it('renders the order heading with a shortened uppercase ID', () => {
    renderOrderDetail()
    expect(screen.getByRole('heading', { name: /order #A1B2C3D4/i })).toBeInTheDocument()
  })

  it('renders the formatted total amount', () => {
    renderOrderDetail()
    expect(screen.getAllByText('$109.97').length).toBeGreaterThanOrEqual(1)
  })

  // ── Status-conditional content ─────────────────────────────────────────

  it('shows the failure reason alert only when status is Failed', () => {
    vi.mocked(useOrder).mockReturnValue({
      order: { ...mockOrder, status: 'Failed', failureReason: 'Book out of stock' },
      status: 'succeeded',
      error: null,
    })
    renderOrderDetail()
    expect(screen.getByRole('alert')).toHaveTextContent('Book out of stock')
  })

  it('does not show a failure reason alert for Confirmed orders', () => {
    renderOrderDetail()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the pending notice only when status is Pending', () => {
    vi.mocked(useOrder).mockReturnValue({
      order: { ...mockOrder, status: 'Pending', failureReason: null },
      status: 'succeeded',
      error: null,
    })
    renderOrderDetail()
    expect(screen.getByText(/your order is being processed/i)).toBeInTheDocument()
  })

  it('does not show the pending notice for Confirmed orders', () => {
    renderOrderDetail()
    expect(screen.queryByText(/your order is being processed/i)).not.toBeInTheDocument()
  })

  // ── Items table ────────────────────────────────────────────────────────

  it('renders the order items table', () => {
    renderOrderDetail()
    expect(screen.getByRole('table', { name: /order items/i })).toBeInTheDocument()
  })

  it('renders each book title in the table', () => {
    renderOrderDetail()
    expect(screen.getByText('Clean Code')).toBeInTheDocument()
    expect(screen.getByText('Refactoring')).toBeInTheDocument()
  })

  it('renders the unit price of the first item', () => {
    renderOrderDetail()
    // $39.99 is the unit price of Clean Code; its subtotal is $79.98 (distinct)
    expect(screen.getByText('$39.99')).toBeInTheDocument()
  })

  it('renders the correct subtotal for an item with quantity > 1', () => {
    renderOrderDetail()
    // Clean Code: 39.99 × 2 = $79.98
    expect(screen.getByText('$79.98')).toBeInTheDocument()
  })

  it('renders a row for every item in the order', () => {
    renderOrderDetail()
    const rows = screen.getAllByRole('row')
    // 1 header row + 2 item rows + 1 footer row = 4
    expect(rows).toHaveLength(4)
  })
})
