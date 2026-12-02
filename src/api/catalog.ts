import type { Product, ProductStatus } from '../types/product'
import { apiClient } from './client'
import { readAmount } from './money'

export interface SpringPage<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export interface ProductResponse {
  id: string
  sku: string
  name: string
  description: string | null
  price: number | string
  currency: string
  status: ProductStatus
  imageUrl: string | null
  categoryId: string | null
  isFeatured: boolean
  createdAt: string
}

export function mapProduct(product: ProductResponse): Product {
  return {
    id: product.id, sku: product.sku, name: product.name, description: product.description ?? '',
    price: readAmount(product.price), currency: product.currency, status: product.status,
    imageUrl: product.imageUrl ?? '', categoryId: product.categoryId ?? '', featured: product.isFeatured,
  }
}

export const catalogApi = {
  async getAllProducts(): Promise<Product[]> {
    const products: Product[] = []
    let page = 0
    let totalPages: number
    do {
      const result = await apiClient.get<SpringPage<ProductResponse>>('/api/v1/products', { params: { page } })
      products.push(...result.content.map(mapProduct))
      totalPages = result.totalPages
      page += 1
    } while (page < totalPages)
    return products
  },

  async getProductById(id: string): Promise<Product> {
    return mapProduct(await apiClient.get<ProductResponse>(`/api/v1/products/${encodeURIComponent(id)}`))
  },
}
