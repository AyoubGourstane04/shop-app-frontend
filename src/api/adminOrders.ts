import { mapOrder, type OrderDetailDto, type OrderDto, type OrderStatus } from './orders'
import type { SpringPage } from './catalog'
import { apiClient } from './client'

type Summary = OrderDto & Pick<OrderDetailDto, 'guest' | 'customer'>
const path = '/api/v1/admin/orders'
export const adminOrdersEnabled = import.meta.env.VITE_ADMIN_ORDERS_ENABLED !== 'false'

export const adminOrdersApi = {
  async list(page: number, query: string, status?: OrderStatus, signal?: AbortSignal) {
    const result = await apiClient.get<SpringPage<Summary>>(path, {
      params: { page, size: 20, query: query.trim() || undefined, status }, signal,
    })
    return { ...result, content: result.content.map(mapOrder) }
  },
  async detail(id: string, signal?: AbortSignal) {
    return mapOrder(await apiClient.get<OrderDetailDto>(path + '/' + encodeURIComponent(id), { signal }))
  },
}
