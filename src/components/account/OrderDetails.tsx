import type { OrderResponse } from '../../api/orders'
import { formatCurrency } from '../../utils/formatCurrency'
import { Badge } from '../ui/Badge'

export function OrderReceipt({ order }: { order: OrderResponse }) {
  return <div className="portal-fields mt-4">
    <h2>{order.orderNumber}</h2>
    <p><Badge>{order.status}</Badge> <time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString()}</time></p>
    <ul className="portal-fields">{order.items.map(line => <li className="flex flex-wrap justify-between gap-2 border-b pb-2" key={line.productId}>
      <span>{line.productName} × {line.quantity}</span>
      <span>{formatCurrency(line.unitPrice, order.currency)} each</span>
    </li>)}</ul>
    <p className="font-bold">Total {formatCurrency(order.totalAmount, order.currency)}</p>
  </div>
}
