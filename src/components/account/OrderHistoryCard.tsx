import type { PortalOrder } from '../../types/portal'
import { formatCurrency } from '../../utils/formatCurrency'
import { ProductImage } from '../catalog/ProductImage'
import { Button } from '../ui/Button'
import { orderDate, OrderStatusBadge } from './OrderDetails'

interface OrderHistoryCardProps {
  order: PortalOrder
  onView: (reference: string) => void
}

export function OrderHistoryCard({ order, onView }: OrderHistoryCardProps) {
  return <article className="portal-panel portal-tile portal-fields">
    <header className="portal-row">
      <div><h3 className="font-extrabold">{order.reference}</h3><time className="text-muted text-sm" dateTime={order.date}>{orderDate.format(new Date(order.date))}</time></div>
      <OrderStatusBadge status={order.status} />
    </header>
    <div className="portal-row">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {order.items.slice(0, 3).map(({ product }) => <div key={product.id} className="portal-thumb"><ProductImage src={product.imageUrl} alt={product.name} /></div>)}
        <span className="text-muted text-sm">{order.summary.itemCount} {order.summary.itemCount === 1 ? 'item' : 'items'}</span>
      </div>
      <strong>{formatCurrency(order.summary.subtotal, order.summary.currency)}</strong>
    </div>
    <Button variant="secondary" className="justify-self-start" aria-label={`View details for ${order.reference}`} onClick={() => onView(order.reference)}>View details</Button>
  </article>
}
