import { Product } from "../types/product"
import { apiClient } from "./client"

export interface ProductQueryParams{
    query?: string
    category?: string
    min?: string | number
    max?: string | number
    featured?: boolean
    sort?: string
    page?: number
    size?: number
    [key: string]: unknown
}

interface SpringPage<T>{
    content: T[]
    totalElements: number
    totalPages: number
    size: number
    number: number
}

function mapProduct(p: any) : Product{
    return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        description: p.description,
        price: Number(p.price),
        currency: p.currency,
        status: p.status,
        categoryId: p.categoryId,
        imageUrl: p.imageUrl,
        images: p.images ?? [],
        stock: p.stock ?? 10,
        featured: p.isFeatured ?? p.featured ?? false,
    }
}

export const catalogApi = {
    getProducts: async (params?: ProductQueryParams): Promise<Product[]> => {
        const response = await apiClient.get<SpringPage<any>>('/api/v1/products', {params})

        return (response.content || []).map(mapProduct)
    },

    getProductById: async (id: string): Promise<Product> => {
        const response = await apiClient.get<any>(`/api/v1/products/${id}`)
        return mapProduct(response)
    },
}