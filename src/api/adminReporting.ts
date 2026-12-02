import { apiClient } from './client'
import type { SpringPage } from './catalog'
import { readAmount } from './money'
import type { PaymentMethod } from '../types/checkout'

export const adminDashboardEnabled = import.meta.env.VITE_ADMIN_DASHBOARD_ENABLED !== 'false'
export const adminPaymentsEnabled = import.meta.env.VITE_ADMIN_PAYMENTS_ENABLED !== 'false'

interface DashboardDto {
  products: { total: number; published: number; draft: number; archived: number }
  inventory: { lowStock: number; soldOut: number }
  orders: { pending: number; confirmed: number; paid: number; cancelled: number }
  paidRevenue: { currency: string; amount: number | string }[]
}

interface AdminPaymentDto {
  id: string
  orderId: string
  orderNumber: string | null
  amount: number | string
  currency: string
  method: PaymentMethod
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  createdAt: string
  externalTransactionId: string | null
}

const paymentsPath = '/api/v1/admin/payments'
const mapPayment = (payment: AdminPaymentDto) => {
  const { id, orderId, orderNumber, amount, currency, method, status, createdAt, externalTransactionId } = payment
  return { id, orderId, orderNumber, amount: readAmount(amount), currency, method, status, createdAt, externalTransactionId }
}

export const adminReportingApi = {
  async dashboard(signal?: AbortSignal) {
    const result = await apiClient.get<DashboardDto>('/api/v1/admin/dashboard', { signal })
    return {
      ...result,
      paidRevenue: result.paidRevenue.map(({ currency, amount }) => ({ currency, amount: readAmount(amount) })),
    }
  },
  async payments(page = 0, signal?: AbortSignal) {
    const result = await apiClient.get<SpringPage<AdminPaymentDto>>(paymentsPath, { params: { page, size: 20 }, signal })
    return { ...result, content: result.content.map(mapPayment) }
  },
  async payment(id: string, signal?: AbortSignal) {
    return mapPayment(await apiClient.get<AdminPaymentDto>(paymentsPath + '/' + encodeURIComponent(id), { signal }))
  },
}
