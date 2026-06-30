import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { PlaceOrderForm } from '../components/PlaceOrderForm'
import { useOrderActions } from '../hooks/useOrders'

vi.mock('../hooks/useOrders', () => ({
  useOrderActions: vi.fn(),
}))

// ─── Helpers ───────────────────────────────────────────────────────────────

function makeActions(overrides: Record<string, unknown> = {}) {
  return {
    submitOrder: vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({ orderId: 'o1' }) }),
    placeStatus: 'idle' as const,
    error: null,
    resetStatus: vi.fn(),
    ...overrides,
  }
}

function renderForm() {
  return render(
    <MemoryRouter initialEntries={['/orders/place']}>
      <Routes>
        <Route path="/orders/place" element={<PlaceOrderForm />} />
        <Route path="/orders/:id" element={<div>Order Detail</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.mocked(useOrderActions).mockReturnValue(makeActions())
})

afterEach(() => {
  vi.resetAllMocks()
})

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('PlaceOrderForm', () => {
  // ── Initial render ─────────────────────────────────────────────────────

  it('renders the "Place Order" heading', () => {
    renderForm()
    expect(screen.getByRole('heading', { name: /place order/i })).toBeInTheDocument()
  })

  it('renders one book-ID input and one quantity input by default', () => {
    renderForm()
    expect(screen.getByLabelText('Book ID for line 1')).toBeInTheDocument()
    expect(screen.getByLabelText('Quantity for line 1')).toBeInTheDocument()
  })

  it('does not show a remove button when there is only one line', () => {
    renderForm()
    expect(screen.queryByLabelText(/remove line/i)).not.toBeInTheDocument()
  })

  it('renders the "+ Add item" button', () => {
    renderForm()
    expect(screen.getByRole('button', { name: /add item/i })).toBeInTheDocument()
  })

  // ── Adding and removing lines ──────────────────────────────────────────

  it('adds a second line when "+ Add item" is clicked', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByRole('button', { name: /add item/i }))
    expect(screen.getByLabelText('Book ID for line 2')).toBeInTheDocument()
    expect(screen.getByLabelText('Quantity for line 2')).toBeInTheDocument()
  })

  it('shows remove buttons on each line after a line is added', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByRole('button', { name: /add item/i }))
    expect(screen.getAllByLabelText(/remove line/i)).toHaveLength(2)
  })

  it('removes the correct row when its remove button is clicked', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.click(screen.getByRole('button', { name: /add item/i }))
    await user.type(screen.getByLabelText('Book ID for line 1'), 'book-uuid-1')
    await user.type(screen.getByLabelText('Book ID for line 2'), 'book-uuid-2')
    await user.click(screen.getByLabelText('Remove line 1'))
    // After removal, the remaining item is re-indexed to line 1
    expect(screen.queryByLabelText('Book ID for line 2')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Book ID for line 1')).toHaveValue('book-uuid-2')
  })

  // ── Submission ─────────────────────────────────────────────────────────

  it('calls submitOrder with correctly parsed OrderLines on submit', async () => {
    const user = userEvent.setup()
    const actions = makeActions()
    vi.mocked(useOrderActions).mockReturnValue(actions)
    renderForm()

    await user.type(screen.getByLabelText('Book ID for line 1'), 'book-uuid-1')
    await user.clear(screen.getByLabelText('Quantity for line 1'))
    await user.type(screen.getByLabelText('Quantity for line 1'), '3')
    await user.click(screen.getByRole('button', { name: /place order/i }))

    expect(actions.submitOrder).toHaveBeenCalledWith([{ bookId: 'book-uuid-1', quantity: 3 }])
  })

  it('navigates to the order detail page after a successful submission', async () => {
    const user = userEvent.setup()
    renderForm()
    await user.type(screen.getByLabelText('Book ID for line 1'), 'some-book-id')
    await user.click(screen.getByRole('button', { name: /place order/i }))
    expect(await screen.findByText('Order Detail')).toBeInTheDocument()
  })

  it('disables the submit button and shows "Placing order..." while loading', () => {
    vi.mocked(useOrderActions).mockReturnValue(makeActions({ placeStatus: 'loading' }))
    renderForm()
    const btn = screen.getByRole('button', { name: /placing order/i })
    expect(btn).toBeDisabled()
  })

  it('shows an error alert when the action returns an error', () => {
    vi.mocked(useOrderActions).mockReturnValue(
      makeActions({ error: 'Insufficient stock', placeStatus: 'failed' }),
    )
    renderForm()
    expect(screen.getByRole('alert')).toHaveTextContent('Insufficient stock')
  })
})
