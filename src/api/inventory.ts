import { apiClient } from "./client"

export interface InventoryResponse{
    id?: string
    productId: string
    availableQuantity: number
    reservedQuantity: number
}

export const inventoryApi = {
    getStock: async (productId: string): Promise<number> => {
        try{
            const response = await apiClient.get<InventoryResponse>(`/api/v1/inventory/${productId}`)
            return response.availableQuantity ?? 0
        }catch{
            return 0
        }
    },

    getBatchStock: async (productIds: string[]): Promise<Record<string, number>> => {
        if(!productIds.length) return {}

        try{
            const response = await apiClient.post<Record<string, number>>('/api/v1/inventory/batch-check', productIds)
            return response || {}
        }catch{
            return {}
        }
    } 
}