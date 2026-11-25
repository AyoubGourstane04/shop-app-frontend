import type { PortalOrder, SavedAddress, OrderStatus } from '../types/portal'
import type { ShippingInformation } from '../types/checkout'
import { storeCurrency } from '../utils/formatCurrency'
import { products } from './products'
import { demoAccounts } from './users'

const { firstName, lastName, email, phone } = demoAccounts.CUSTOMER.profile
const alex: ShippingInformation = {
  firstName, lastName, email, phone: phone ?? '', address: '24 Willow Street', city: 'Brooklyn', postalCode: '11201', country: 'United States',
}
const jordan: ShippingInformation = {
  firstName: 'Jordan', lastName: 'Ellis', email: 'jordan@example.com', phone: '+1 503 555 0112',
  address: '18 Alder Avenue', city: 'Portland', postalCode: '97205', country: 'United States',
}

export const mockAddresses: Record<string, SavedAddress[]> = {
  alex: [
    { id: 'home', shipping: alex, primary: true },
    { id: 'office', shipping: { ...alex, address: '90 Jay Street', postalCode: '11201' }, primary: false },
  ],
}

function sampleOrder(reference: string, date: string, status: OrderStatus, shipping: ShippingInformation,
  customerId: string | null, selections: [number, number][], delivered = false): PortalOrder {
  const items = selections.map(([index, quantity]) => ({ product: products[index], quantity }))
  return {
    reference, date, status, shipping, customerId, items, delivered,
    summary: {
      currency: storeCurrency,
      subtotal: items.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0),
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    },
  }
}

export const mockOrders = [
  sampleOrder('FF-7D6C775C', '2026-11-12T12:00:00Z', 'PAID', alex, 'alex', [[0, 2], [3, 1]], true),
  sampleOrder('FF-92EB45AF', '2026-11-09T12:00:00Z', 'PENDING', jordan, null, [[1, 1], [5, 1]]),
  sampleOrder('FF-14AD92C1', '2026-10-22T12:00:00Z', 'CANCELLED', alex, 'alex', [[2, 1]]),
]
