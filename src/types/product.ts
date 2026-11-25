export type ProductStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export interface Product {
  id: string
  sku: string
  name: string
  description: string
  price: number
  currency: string
  status: ProductStatus
  categoryId: string
  imageUrl: string
  images?: string[]
  stock?: number
  featured?: boolean
}

export interface Category {
  id: string
  name: string
  slug: string
}
