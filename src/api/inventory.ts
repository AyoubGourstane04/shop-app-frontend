import { ApiError, apiClient } from './client'

export interface InventoryResponse {
  productId: string
  availableQuantity: number
  reservedQuantity: number
}

export interface InventoryAdjustmentRequest { delta: number; reason: string }
export const inventoryAdjustmentsEnabled = import.meta.env.VITE_ADMIN_INVENTORY_ADJUSTMENT_ENABLED !== 'false'

const inventoryPath = (id: string) => `/api/v1/inventory/${encodeURIComponent(id)}`

function isQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function checkedInventory(inventory: InventoryResponse, productId: string) {
  if (!inventory || !isQuantity(inventory.availableQuantity) ||
      !isQuantity(inventory.reservedQuantity)) throw new Error('The server returned invalid inventory.')
  // The current Spring mapper can return the inventory row ID in productId.
  return { ...inventory, productId }
}

export const inventoryApi = {
  async adjust(productId: string, request: InventoryAdjustmentRequest, key: string, jwt: string) {
    if (!jwt) throw new ApiError(401, 'Administrator authorization is required.')
    const record = await apiClient.post<InventoryResponse>(
      '/api/v1/admin/inventory/' + encodeURIComponent(productId) + '/adjust',
      request, { authorization: jwt, headers: { 'Idempotency-Key': key } },
    )
    return checkedInventory(record, productId)
  },
  async getRecord(productId: string, signal?: AbortSignal): Promise<InventoryResponse | null> {
    try {
      const inventory = await apiClient.get<InventoryResponse>(inventoryPath(productId), { signal })
      return checkedInventory(inventory, productId)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  },

  async getStock(productId: string): Promise<number | undefined> {
    return (await inventoryApi.getRecord(productId))?.availableQuantity
  },

  async getBatchStock(productIds: string[]): Promise<Record<string, number>> {
    const stock: Record<string, number> = Object.create(null)
    for (let start = 0; start < productIds.length; start += 50) {
      const batch = productIds.slice(start, start + 50)
      const result = await apiClient.post<Record<string, unknown>>('/api/v1/inventory/batch-check', batch)
      for (const id of batch) {
        const quantity = result[id]
        if (isQuantity(quantity)) stock[id] = quantity
      }
    }
    return stock
  },

  initialize(productId: string, quantity: number) {
    return apiClient.post<void>(`${inventoryPath(productId)}/initialize`, undefined, { params: { quantity } })
  },
}
