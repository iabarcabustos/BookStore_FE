import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BookForm } from '../components/BookForm'
import { useBookMutations } from '../hooks/useBooks'
import type { Book } from '../types'

vi.mock('../hooks/useBooks', () => ({
  useBookMutations: vi.fn(),
}))

// ─── Fixtures ──────────────────────────────────────────────────────────────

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
  authors: ['Robert C. Martin', 'Uncle Bob'],
}

function makeMutations(overrides: Record<string, unknown> = {}) {
  return {
    create: vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue(mockBook) }),
    update: vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue(mockBook) }),
    remove: vi.fn(),
    mutationStatus: 'idle' as const,
    error: null,
    resetStatus: vi.fn(),
    ...overrides,
  }
}

beforeEach(() => {
  vi.mocked(useBookMutations).mockReturnValue(makeMutations())
})

afterEach(() => {
  vi.resetAllMocks()
})

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('BookForm — create mode', () => {
  it('renders the "Add New Book" heading when no book prop is provided', () => {
    render(<BookForm />)
    expect(screen.getByRole('heading', { name: /add new book/i })).toBeInTheDocument()
  })

  it('renders a "Create Book" submit button', () => {
    render(<BookForm />)
    expect(screen.getByRole('button', { name: /create book/i })).toBeInTheDocument()
  })

  it('renders all seven field inputs', () => {
    render(<BookForm />)
    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(screen.getByLabelText('ISBN')).toBeInTheDocument()
    expect(screen.getByLabelText('Genre')).toBeInTheDocument()
    expect(screen.getByLabelText('Authors')).toBeInTheDocument()
    expect(screen.getByLabelText(/price/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/stock quantity/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/published date/i)).toBeInTheDocument()
  })

  it('renders the authors comma-separation hint', () => {
    render(<BookForm />)
    expect(screen.getByText(/separate multiple authors with commas/i)).toBeInTheDocument()
  })

  it('calls create with the correct payload on submit', async () => {
    const user = userEvent.setup()
    const mutations = makeMutations()
    vi.mocked(useBookMutations).mockReturnValue(mutations)
    render(<BookForm />)

    await user.type(screen.getByLabelText('Title'), 'New Book')
    await user.type(screen.getByLabelText('ISBN'), '1234567890')
    await user.type(screen.getByLabelText('Genre'), 'Fiction')
    await user.type(screen.getByLabelText('Authors'), 'Author A, Author B')
    await user.type(screen.getByLabelText(/price/i), '19.99')
    await user.type(screen.getByLabelText(/stock quantity/i), '5')
    await user.type(screen.getByLabelText(/published date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /create book/i }))

    expect(mutations.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'New Book',
        isbn: '1234567890',
        genre: 'Fiction',
        authors: ['Author A', 'Author B'],
        price: 19.99,
        stockQuantity: 5,
        publishedDate: '2024-01-01',
      }),
    )
  })

  it('calls onSuccess after a successful create', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    render(<BookForm onSuccess={onSuccess} />)

    await user.type(screen.getByLabelText('Title'), 'T')
    await user.type(screen.getByLabelText('ISBN'), 'I')
    await user.type(screen.getByLabelText('Genre'), 'G')
    await user.type(screen.getByLabelText('Authors'), 'A')
    await user.type(screen.getByLabelText(/price/i), '1')
    await user.type(screen.getByLabelText(/stock quantity/i), '1')
    await user.type(screen.getByLabelText(/published date/i), '2024-01-01')
    await user.click(screen.getByRole('button', { name: /create book/i }))

    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  it('calls onCancel when the Cancel button is clicked', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(<BookForm onCancel={onCancel} />)
    await user.click(screen.getByRole('button', { name: /cancel/i }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('does not render a Cancel button when onCancel is not provided', () => {
    render(<BookForm />)
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
  })

  it('displays an error alert when the mutation returns an error', () => {
    vi.mocked(useBookMutations).mockReturnValue(
      makeMutations({ error: 'Something went wrong', mutationStatus: 'failed' }),
    )
    render(<BookForm />)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
  })

  it('disables the submit button and shows "Saving..." while the mutation is loading', () => {
    vi.mocked(useBookMutations).mockReturnValue(
      makeMutations({ mutationStatus: 'loading' }),
    )
    render(<BookForm />)
    const btn = screen.getByRole('button', { name: /saving/i })
    expect(btn).toBeDisabled()
  })
})

describe('BookForm — edit mode', () => {
  it('renders the "Edit Book" heading when a book prop is provided', () => {
    render(<BookForm book={mockBook} />)
    expect(screen.getByRole('heading', { name: /edit book/i })).toBeInTheDocument()
  })

  it('renders an "Update Book" submit button', () => {
    render(<BookForm book={mockBook} />)
    expect(screen.getByRole('button', { name: /update book/i })).toBeInTheDocument()
  })

  it('pre-fills the title input from the book prop', () => {
    render(<BookForm book={mockBook} />)
    expect(screen.getByLabelText('Title')).toHaveValue('Clean Code')
  })

  it('pre-fills the genre input from the book prop', () => {
    render(<BookForm book={mockBook} />)
    expect(screen.getByLabelText('Genre')).toHaveValue('Technology')
  })

  it('joins multiple authors with ", " in the authors input', () => {
    render(<BookForm book={mockBook} />)
    expect(screen.getByLabelText('Authors')).toHaveValue('Robert C. Martin, Uncle Bob')
  })

  it('pre-fills the price input from the book prop', () => {
    render(<BookForm book={mockBook} />)
    expect(screen.getByLabelText(/price/i)).toHaveValue(39.99)
  })

  it('calls update with the book id and updated payload on submit', async () => {
    const user = userEvent.setup()
    const mutations = makeMutations()
    vi.mocked(useBookMutations).mockReturnValue(mutations)
    render(<BookForm book={mockBook} />)

    const titleInput = screen.getByLabelText('Title')
    await user.clear(titleInput)
    await user.type(titleInput, 'Updated Title')
    await user.click(screen.getByRole('button', { name: /update book/i }))

    expect(mutations.update).toHaveBeenCalledWith(
      'b1',
      expect.objectContaining({ title: 'Updated Title' }),
    )
  })
})
