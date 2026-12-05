import type { PaymentMethod, ShippingInformation } from '../types/checkout'
import { ApiError, apiClient, getStoredToken, requestWithHeaders } from './client'
import { readAmount } from './money'

export interface CheckoutRequest {
  currency: string
  items: { productId: string; quantity: number }[]
  shipping: ShippingInformation
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PAID' | 'CANCELLED'

export interface OrderResponse {
  id: string
  orderNumber: string
  customerId: string
  status: OrderStatus
  totalAmount: number
  currency: string
  items: { productId: string; productName: string; unitPrice: number; quantity: number }[]
  createdAt: string
  expiresAt?: string | null
}

export type OrderDto = Omit<OrderResponse, 'totalAmount' | 'items'> & {
  totalAmount: number | string
  items: (Omit<OrderResponse['items'][number], 'unitPrice'> & { unitPrice: number | string })[]
}

export function mapOrder<T extends OrderDto>(order: T): Omit<T, 'totalAmount' | 'items'> & Pick<OrderResponse, 'totalAmount' | 'items'> {
  return {
    ...order,
    totalAmount: readAmount(order.totalAmount),
    items: order.items.map(line => ({ ...line, unitPrice: readAmount(line.unitPrice) })),
  }
}

export interface OrderDetail extends OrderResponse {
  shipping: ShippingInformation | null
  guest: boolean
  customer: { id: string; name: string } | null
  payment: { status: 'PENDING' | 'SUCCESS' | 'FAILED'; method: PaymentMethod } | null
}

export type OrderDetailDto = OrderDto & Omit<OrderDetail, keyof OrderResponse>
export const authorizedOrdersEnabled = import.meta.env.VITE_AUTHORIZED_ORDERS_ENABLED !== 'false'
interface PaymentResponse {
  id: string
  orderId: string
  amount: number | string
  currency: string
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  paymentMethod: PaymentMethod
  externalTransactionId: string | null
}

export const ordersApi = {
  async checkout(request: CheckoutRequest, key: string, jwt: string | null) {
    if (jwt === '') throw new ApiError(401, 'Sign in again to continue checkout.')
    const { data, headers } = await requestWithHeaders<OrderDto>('/api/v1/orders/checkout', {
      method: 'POST',
      body: JSON.stringify(request),
      authorization: jwt,
      headers: { 'Idempotency-Key': key },
    })
    const guestToken = headers.get('X-Guest-Checkout-Token')
    if (jwt && guestToken) throw new ApiError(401, 'Checkout identity could not be confirmed.')
    if (!jwt && !guestToken) throw new ApiError(502, 'Guest checkout proof is missing. Retry the same checkout.')
    return { order: mapOrder(data), guestToken }
  },
  async detail(id: string, auth: OrderAuthorization, signal?: AbortSignal): Promise<OrderDetail> {
    return mapOrder(await apiClient.get<OrderDetailDto>(orderPath(id), { ...orderCredentials(auth), signal }))
  },
  async cancel(id: string, auth: OrderAuthorization) {
    return mapOrder(await apiClient.post<OrderDto>(orderPath(id) + '/cancel', undefined, orderCredentials(auth)))
  },
  async getMyOrders(signal?: AbortSignal) {
    const orders = await apiClient.get<OrderDto[]>('/api/v1/orders/my-orders', { signal })
    return orders.map(mapOrder)
  },
}

export const localPaymentEnabled =
  import.meta.env.VITE_LOCAL_PAYMENT_ENABLED === 'true' &&
  typeof window !== 'undefined' &&
  (
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) ||
    (
      window.location.hostname === 'formandfield.dpdns.org' &&
      window.location.protocol === 'https:'
    )
  )

export type OrderAuthorization =
  | { kind: 'customer'; jwt: string }
  | { kind: 'guest'; token: string }

const orderPath = (id: string) => '/api/v1/orders/' + encodeURIComponent(id)
export const customerOrderAuthorization = (): OrderAuthorization => ({ kind: 'customer', jwt: getStoredToken() ?? '' })

function orderCredentials(auth: OrderAuthorization) {
  if (!(auth.kind === 'customer' ? auth.jwt : auth.token)) throw new ApiError(401, 'Order authorization is missing.')
  return auth.kind === 'customer' ? { authorization: auth.jwt, headers: new Headers() }
    : { authorization: null, headers: new Headers({ 'X-Guest-Checkout-Token': auth.token }) }
}

export async function payOrder(orderId: string, paymentMethod: PaymentMethod, key: string, auth: OrderAuthorization) {
  if (!localPaymentEnabled) throw new Error('Payments are limited to local verification.')
  const { authorization, headers } = orderCredentials(auth)
  headers.set('Idempotency-Key', key)
  const payment = await apiClient.post<PaymentResponse>(
    '/api/v1/payments/' + encodeURIComponent(orderId),
    { paymentMethod },
    { headers, authorization },
  )
  return { ...payment, amount: readAmount(payment.amount) }
}
