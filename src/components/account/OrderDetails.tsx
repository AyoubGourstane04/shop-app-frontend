import type { OrderStatus, PortalOrder } from '../../types/portal'
import { Badge } from '../ui/Badge'
import { Modal } from '../ui/Modal'
import { OrderSummary } from '../checkout/OrderSummary'

export const orderDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

interface OrderStatusBadgeProps { status: OrderStatus }

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  return <Badge className={`status-badge status-${status.toLowerCase()}`}>{status}</Badge>
}

interface OrderDetailsProps {
  order?: PortalOrder
  onClose: () => void
  drawer?: boolean
}

export function OrderDetails({ order, onClose, drawer }: OrderDetailsProps) {
  const shipping = order?.shipping
  return <Modal id="portal-order-details" title={order ? `Order ${order.reference}` : 'Order details'} open={Boolean(order)} onClose={onClose} drawer={drawer}>
    {order && shipping && <div className={drawer ? "portal-fields receipt-scroll" : "portal-fields"}>
      <div className="flex flex-wrap items-center gap-3">
        <OrderStatusBadge status={order.status} />
        <time className="text-muted text-sm" dateTime={order.date}>{orderDate.format(new Date(order.date))}</time>
      </div>
      <section className="portal-panel portal-tile">
        <h3 className="font-extrabold">Shipping details</h3>
        <address className="mt-2 not-italic text-muted">
          {shipping.firstName} {shipping.lastName}<br />{shipping.address}<br />
          {shipping.city}, {shipping.postalCode}<br />{shipping.country}<br />{shipping.email}<br />{shipping.phone}
        </address>
        <p className="mt-3 text-sm font-bold">Delivery status · {order.status === 'CANCELLED' ? 'Cancelled' : order.delivered ? 'Delivered' : order.status === 'PENDING' ? 'Awaiting payment' : 'Preparing shipment'}</p>
      </section>
      <OrderSummary items={order.items} summary={order.summary} id="receipt-summary" />
    </div>}
  </Modal>
}
