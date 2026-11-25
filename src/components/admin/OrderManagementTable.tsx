import type { OrderStatus, PortalOrder } from '../../types/portal'
import { formatCurrency } from '../../utils/formatCurrency'
import { OrderStatusBadge, orderDate } from '../account/OrderDetails'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'

interface OrderManagementTableProps {
  orders: PortalOrder[]
  onUpdateOrderStatus: (reference: string, status: OrderStatus) => void
  onView: (reference: string) => void
}

export function OrderManagementTable({ orders, onUpdateOrderStatus, onView }: OrderManagementTableProps) {
  return <div className="portal-table-wrap" role="region" aria-label="Order management table" tabIndex={0}>
    <table className="portal-table">
      <caption className="sr-only">Manage store orders</caption>
      <thead><tr>{['Order', 'Date', 'Customer', 'Total', 'Payment', 'Change status', 'Details'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{orders.map(order => <tr key={order.reference}>
        <th scope="row">{order.reference}</th>
        <td><time dateTime={order.date}>{orderDate.format(new Date(order.date))}</time></td>
        <td>{order.shipping.firstName} {order.shipping.lastName}</td>
        <td>{formatCurrency(order.summary.subtotal, order.summary.currency)}</td>
        <td><OrderStatusBadge status={order.status} /></td>
        <td><Select aria-label={`Payment status for ${order.reference}`} value={order.status} onChange={event => {
          const status = event.target.value
          if (status === 'PENDING' || status === 'PAID' || status === 'CANCELLED') onUpdateOrderStatus(order.reference, status)
        }}><option value="PENDING">Pending</option><option value="PAID">Paid</option><option value="CANCELLED">Cancelled</option></Select></td>
        <td><Button variant="secondary" aria-label={`View order ${order.reference}`} onClick={() => onView(order.reference)}>View order</Button></td>
      </tr>)}</tbody>
    </table>
  </div>
}
