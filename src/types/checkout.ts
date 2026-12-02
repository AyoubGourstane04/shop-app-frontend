export type PaymentMethod = 'CARD' | 'TIMEOUT' | 'FAIL_CARD'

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
