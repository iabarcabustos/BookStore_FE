export interface CartItem {
  bookId: string
  title: string
  price: number
  quantity: number
}

export type AddToCartPayload = Omit<CartItem, 'quantity'>
