import type { ReactNode } from 'react'
import type { CartItem, CartSummary as Totals } from '../../types/cart'
import { formatCurrency } from '../../utils/formatCurrency'
import { ProductImage } from '../catalog/ProductImage'
import { CartSummary } from '../cart/CartSummary'

interface OrderSummaryProps { items: CartItem[]; summary: Totals; children?: ReactNode; label?: string; id?: string }

export function OrderSummary({ items, summary, children, label = 'Total', id = 'order-summary-heading' }: OrderSummaryProps) {
  return <section className="order-summary" aria-labelledby={id}>
    <h2 id={id}>Order summary</h2>
    <ul className="my-4">
      {items.map(({ product, quantity }) => <li className="summary-row" key={product.id}>
        <div className="product-photo"><ProductImage src={product.imageUrl} alt={product.name} /></div>
        <div className="min-w-0"><p className="font-bold">{product.name}</p><p className="text-muted text-sm">Qty {quantity}</p></div>
        <p className="summary-price font-bold">{formatCurrency(product.price * quantity, product.currency)}</p>
      </li>)}
    </ul>
    <CartSummary summary={summary} label={label} />
    {children}
  </section>
}
