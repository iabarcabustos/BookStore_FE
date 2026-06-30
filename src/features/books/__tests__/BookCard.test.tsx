import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BookCard } from '../components/BookCard'
import type { Book } from '../types'

const mockBook: Book = {
  id: 'b1',
  title: 'Clean Code',
  isbn: '9780132350884',
  price: 39.99,
  stockQuantity: 10,
  publishedDate: '2008-08-01T00:00:00',
  createdAt: '2024-01-01T00:00:00',
  updatedAt: '2024-01-01T00:00:00',
  genre: 'Technology',
  authors: ['Robert C. Martin'],
}

describe('BookCard', () => {
  // ── Content rendering ──────────────────────────────────────────────────

  it('renders the book title', () => {
    render(<BookCard book={mockBook} />)
    expect(screen.getByText('Clean Code')).toBeInTheDocument()
  })

  it('renders the author names joined by comma', () => {
    render(<BookCard book={mockBook} />)
    expect(screen.getByText('Robert C. Martin')).toBeInTheDocument()
  })

  it('renders multiple authors joined by comma', () => {
    render(<BookCard book={{ ...mockBook, authors: ['Author One', 'Author Two'] }} />)
    expect(screen.getByText('Author One, Author Two')).toBeInTheDocument()
  })

  it('renders the genre', () => {
    render(<BookCard book={mockBook} />)
    expect(screen.getByText('Technology')).toBeInTheDocument()
  })

  it('renders the price formatted to 2 decimal places', () => {
    render(<BookCard book={mockBook} />)
    expect(screen.getByText('$39.99')).toBeInTheDocument()
  })

  it('renders whole-number price with two decimal places', () => {
    render(<BookCard book={{ ...mockBook, price: 25 }} />)
    expect(screen.getByText('$25.00')).toBeInTheDocument()
  })

  // ── Stock display ──────────────────────────────────────────────────────

  it('shows stock count when stockQuantity is positive', () => {
    render(<BookCard book={mockBook} />)
    expect(screen.getByText('10 in stock')).toBeInTheDocument()
  })

  it('shows "Out of stock" when stockQuantity is 0', () => {
    render(<BookCard book={{ ...mockBook, stockQuantity: 0 }} />)
    expect(screen.getByText('Out of stock')).toBeInTheDocument()
  })

  // ── Interactivity ──────────────────────────────────────────────────────

  it('calls onClick with the book id when clicked', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<BookCard book={mockBook} onClick={onClick} />)
    await user.click(screen.getByRole('button', { name: /Clean Code/i }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledWith('b1')
  })

  it('calls onClick when Enter key is pressed', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<BookCard book={mockBook} onClick={onClick} />)
    const card = screen.getByRole('button', { name: /Clean Code/i })
    card.focus()
    await user.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledWith('b1')
  })

  it('does not render role=button when no onClick is provided', () => {
    render(<BookCard book={mockBook} />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('does not call any handler when onClick is undefined and card is clicked', async () => {
    const user = userEvent.setup()
    render(<BookCard book={mockBook} />)
    // Should not throw
    await user.click(screen.getByText('Clean Code'))
  })
})
