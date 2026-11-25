import type { Category, Product } from '../../types/product'
import { ProductCard } from './ProductCard'

export interface PurchaseActions {
  onAdd: (product: Product, quantity?: number) => void
  available: (product: Product) => number
}

interface ProductGridProps extends PurchaseActions {
  products: Product[]
  categories: Category[]
}

export function ProductGrid({ products, categories, onAdd, available }: ProductGridProps) {
  return <div className="product-grid">
    {products.map(product => <ProductCard key={product.id} product={product}
      categoryName={categories.find(category => category.id === product.categoryId)?.name ?? ''}
      canAdd={available(product) > 0} onAddToCart={onAdd} />)}
  </div>
}
