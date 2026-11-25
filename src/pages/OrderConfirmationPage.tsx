import { Check, ClipboardList } from 'lucide-react'
import { Link } from 'react-router-dom'
import { OrderSummary } from '../components/checkout/OrderSummary'
import { Container } from '../components/layout/Container'
import type { Order } from '../types/checkout'

interface OrderConfirmationPageProps { order: Order | null }

export function OrderConfirmationPage({ order }: OrderConfirmationPageProps) {
  return <Container className="page-space">
    <div className="confirmation">
      <div className="catalog-intro text-center">
        <span className="confirmation-icon">{order ? <Check size={29} /> : <ClipboardList size={29} />}</span>
        <h1>{order ? 'Order confirmed' : 'No order to display'}</h1>
        <p className="text-muted">{order ? 'Your mock order was placed successfully. No payment was taken.' : 'Complete a mock checkout to see your order here.'}</p>
        {order && <p className="mt-4 text-sm font-bold">Order reference {order.reference}</p>}
      </div>
      {order && <OrderSummary items={order.items} summary={order.summary} />}
      <Link to="/products" className="button button-primary mt-5">Continue shopping</Link>
    </div>
  </Container>
}
