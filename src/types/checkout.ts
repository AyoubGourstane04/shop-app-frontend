import type { CartItem, CartSummary } from './cart'

export type PaymentMethod = 'CREDIT_CARD' | 'PAYPAL' | 'FAIL_CARD'

export interface ShippingInformation {
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  city: string
  postalCode: string
  country: string
}

export interface CheckoutFormData {
  shipping: ShippingInformation
  paymentMethod: PaymentMethod
}

export interface Order {
  reference: string
  items: CartItem[]
  summary: CartSummary
}
