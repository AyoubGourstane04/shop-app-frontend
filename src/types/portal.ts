import type { Order, ShippingInformation } from './checkout'

export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELLED'

export interface PortalOrder extends Order {
  customerId: string | null
  date: string
  status: OrderStatus
  shipping: ShippingInformation
  delivered?: boolean
}

export interface SavedAddress {
  id: string
  shipping: ShippingInformation
  primary: boolean
}
