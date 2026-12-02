import { ApiError, apiClient, getStoredToken } from './client'
import { mapProduct, type ProductResponse, type SpringPage } from './catalog'
import type { ProductStatus } from '../types/product'

export interface ProductWrite {
  sku: string
  name: string
  price: number
  currency: string
  description?: string | null
  categoryId?: string | null
  imageUrl?: string | null
  isFeatured: boolean
}

export type CreateProductRequest = ProductWrite
export type ProductSort = 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc'

export interface AdminProductQuery {
  page?: number
  size?: number
  query?: string
  status?: ProductStatus
  category?: string
  sort?: ProductSort
}

export const adminProductManagementEnabled = import.meta.env.VITE_ADMIN_PRODUCT_MANAGEMENT_ENABLED !== 'false'
const productsPath = '/api/v1/admin/products'
const productPath = (id: string) => productsPath + '/' + encodeURIComponent(id)

function adminAuthorization() {
  const token = getStoredToken()
  if (!token) throw new ApiError(401, 'Sign in as an administrator to manage products.')
  return token
}

export const adminProductsApi = {
  async create(request: CreateProductRequest) {
    return mapProduct(await apiClient.post<ProductResponse>('/api/v1/products', request, { authorization: adminAuthorization() }))
  },
  async list({ page = 0, size = 20, query, category, status, sort }: AdminProductQuery = {}, signal?: AbortSignal) {
    const result = await apiClient.get<SpringPage<ProductResponse>>(productsPath, {
      authorization: adminAuthorization(), signal,
      params: { page, size, query: query?.trim() || undefined, category: category?.trim() || undefined, status, sort },
    })
    return { ...result, content: result.content.map(mapProduct) }
  },
  async detail(id: string, signal?: AbortSignal) {
    return mapProduct(await apiClient.get<ProductResponse>(productPath(id), { authorization: adminAuthorization(), signal }))
  },
  async update(id: string, request: ProductWrite) {
    return mapProduct(await apiClient.put<ProductResponse>(productPath(id), request, { authorization: adminAuthorization() }))
  },
  async updateStatus(id: string, status: ProductStatus) {
    return mapProduct(await apiClient.patch<ProductResponse>(productPath(id) + '/status', { status }, { authorization: adminAuthorization() }))
  },
}
