import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authorizedOrdersEnabled, customerOrderAuthorization, ordersApi, type OrderResponse } from '../../api/orders'
import { Container } from '../layout/Container'
import { Button } from '../ui/Button'

export function CheckoutRecovery({ reference, authenticated, onResolved }: {
  reference: string
  authenticated: boolean
  onResolved: (order: OrderResponse) => void
}) {
  const [busy, setBusy] = useState(false)
  const [order, setOrder] = useState<OrderResponse>()
  const [message, setMessage] = useState('')

  async function check() {
    setBusy(true)
    setMessage('')
    try {
      const found = (await ordersApi.getMyOrders()).find(entry => entry.orderNumber === reference)
      setOrder(found && authorizedOrdersEnabled ? await ordersApi.detail(found.id, customerOrderAuthorization()) : found)
      setMessage(found ? `Order status: ${found.status}.` : 'No matching order was found in your order history.')
    } catch {
      setMessage('Could not check your order. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <Container className="page-space">
    <div className="portal-panel portal-tile portal-fields">
      <h1>Recover your checkout</h1>
      <p>Your previous checkout may still be active. {reference && <>Keep order reference <strong>{reference}</strong> for follow-up.</>}</p>
      {authenticated && reference
        ? <p>Check your order history for the latest status before starting another checkout.</p>
        : <p>Automatic recovery is unavailable for this attempt. Ask the store team to verify its status before starting another checkout.</p>}
      {message && <p role="status">{message}</p>}
      <div className="flex flex-wrap gap-3">
        {authenticated && reference && <Button variant="secondary" disabled={busy} onClick={() => void check()}>{busy ? 'Checking…' : 'Check order status'}</Button>}
        {authenticated && <Link className="button button-secondary" to={order ? `/account/orders/${order.id}` : '/account/orders'}>View my {order ? 'order' : 'orders'}</Link>}
        {order && ['PAID', 'CANCELLED'].includes(order.status) && <Button onClick={() => onResolved(order)}>{order.status === 'PAID' ? 'View confirmation' : 'Return to checkout'}</Button>}
      </div>
    </div>
  </Container>
}

