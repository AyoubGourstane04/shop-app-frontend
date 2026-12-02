import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types/product'
import { formatCurrency } from '../../utils/formatCurrency'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { ProductImage } from './ProductImage'

interface ProductCardProps {
  product: Product
  categoryName: string
  canAdd: boolean
  onAddToCart: (product: Product) => void
}

export function ProductCard({ product, categoryName, canAdd, onAddToCart }: ProductCardProps) {
  const availability = product.stock === 0 ? 'Sold out' : (product.stock ?? Infinity) <= 3 ? 'Low stock' : ''
  const unavailable = product.stock === undefined ? 'Stock unavailable' : product.stock === 0 ? 'Sold out' : 'Stock limit reached'
  return <article className="product-card">
    <Link to={`/products/${product.id}`} className="product-photo" tabIndex={-1} aria-hidden="true">
      <ProductImage src={product.imageUrl} alt={product.name} />
      {availability && <div className="product-badge"><Badge>{availability}</Badge></div>}
    </Link>
    <div className="product-caption">
      <div><p className="text-muted text-[.8125rem]">{categoryName}</p><h3 className="font-extrabold"><Link to={`/products/${product.id}`}>{product.name}</Link></h3></div>
      <p className="font-bold">{formatCurrency(product.price, product.currency)}</p>
    </div>
    <Button variant="secondary" disabled={!canAdd} aria-label={canAdd ? `Add to bag: ${product.name}` : `${product.name}: ${unavailable}`} onClick={() => onAddToCart(product)} className="w-full">
      {canAdd && <Plus size={16} />} {canAdd ? 'Add to bag' : unavailable}
    </Button>
  </article>
}
