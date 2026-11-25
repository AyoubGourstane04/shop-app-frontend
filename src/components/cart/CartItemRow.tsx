import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import type { CartItem } from '../../types/cart'
import { formatCurrency } from '../../utils/formatCurrency'
import { ProductImage } from '../catalog/ProductImage'
import { Button } from '../ui/Button'
import { Quantity } from '../ui/Quantity'

interface CartItemRowProps {
  item: CartItem
  onChange: (id: string, quantity: number) => void
  onRemove: (id: string) => void
  onView: () => void
}

export function CartItemRow({ item: { product, quantity }, onChange, onRemove, onView }: CartItemRowProps) {
  return <li className="cart-row">
    <div className="product-photo"><ProductImage src={product.imageUrl} alt={product.name} /></div>
    <div className="min-w-0">
      <Link className="font-extrabold hover:underline" to={`/products/${product.id}`} onClick={onView}>{product.name}</Link>
      <p className="text-muted mt-1 text-sm">{formatCurrency(product.price, product.currency)} each</p>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <Quantity label={`${product.name} quantity`} value={quantity} max={product.stock ?? Infinity} onChange={value => onChange(product.id, value)} />
        <Button variant="icon" aria-label={`Remove ${product.name}`} onClick={() => onRemove(product.id)}><Trash2 size={17} /></Button>
      </div>
    </div>
  </li>
}
