import type { Product } from './product'

export interface CartItem {
  product: Product
  quantity: number
}

export interface CartSummary {
  subtotal: number
  itemCount: number
  currency: string
}
