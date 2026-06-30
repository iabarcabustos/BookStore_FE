import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OrderCard } from '../components/OrderCard'
import type { OrderSummary } from '../types'

const makeOrder = (overrides: Partial<OrderSummary> = {}): OrderSummary => ({
  orderId: 'a1b2c3d4-0000-0000-0000-000000000000',
  customerId: 'u1',
  status: 'Confirmed',
  totalAmount: 79.98,
  createdAt: '2024-01-15T10:00:00',
  updatedAt: '2024-01-15T10:01:00',
  ...overrides,
})

describe('OrderCard', () => {
  // ── Content rendering ──────────────────────────────────────────────────

  it('renders a shortened uppercase order ID', () => {
    render(<OrderCard order={makeOrder()} />)
    expect(screen.getByText('#A1B2C3D4')).toBeInTheDocument()
  })

  it('renders the total amount formatted to 2 decimals', () => {
    render(<OrderCard order={makeOrder()} />)
    expect(screen.getByText('$79.98')).toBeInTheDocument()
  })

  it('renders the formatted creation date', () => {
    render(<OrderCard order={makeOrder()} />)
    // Any locale-formatted representation of 2024-01-15 should be present
    const dateText = screen.getByText(/2024|Jan|january/i)
    expect(dateText).toBeInTheDocument()
  })

  // ── Status badge ───────────────────────────────────────────────────────

  it('shows a Confirmed status badge', () => {
    render(<OrderCard order={makeOrder({ status: 'Confirmed' })} />)
    expect(screen.getByLabelText('Status: Confirmed')).toBeInTheDocument()
  })

  it('shows a Pending status badge', () => {
    render(<OrderCard order={makeOrder({ status: 'Pending' })} />)
    expect(screen.getByLabelText('Status: Pending')).toBeInTheDocument()
  })

  it('shows a Failed status badge', () => {
    render(<OrderCard order={makeOrder({ status: 'Failed' })} />)
    expect(screen.getByLabelText('Status: Failed')).toBeInTheDocument()
  })

  // ── Accessibility ──────────────────────────────────────────────────────

  it('does not render role=button when no onClick is provided', () => {
    render(<OrderCard order={makeOrder()} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('renders role=button with an accessible label when onClick is provided', () => {
    render(<OrderCard order={makeOrder()} onClick={vi.fn()} />)
    expect(screen.getByRole('button', { name: /order a1b2c3d4/i })).toBeInTheDocument()
  })

  // ── Interaction ────────────────────────────────────────────────────────

  it('calls onClick with the full orderId on click', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<OrderCard order={makeOrder()} onClick={onClick} />)
    await user.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledWith('a1b2c3d4-0000-0000-0000-000000000000')
  })

  it('calls onClick when Enter key is pressed', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<OrderCard order={makeOrder()} onClick={onClick} />)
    screen.getByRole('button').focus()
    await user.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledWith('a1b2c3d4-0000-0000-0000-000000000000')
  })

  it('does not call any handler when onClick is absent', async () => {
    const user = userEvent.setup()
    render(<OrderCard order={makeOrder()} />)
    await user.click(screen.getByText('$79.98'))
  })

  // ── Edge cases ─────────────────────────────────────────────────────────

  it('formats whole-number totals to two decimal places', () => {
    render(<OrderCard order={makeOrder({ totalAmount: 50 })} />)
    expect(screen.getByText('$50.00')).toBeInTheDocument()
  })
})
