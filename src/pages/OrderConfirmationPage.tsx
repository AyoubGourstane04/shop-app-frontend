import { Check, ClipboardList } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { authorizedOrdersEnabled, customerOrderAuthorization, ordersApi, type OrderDetail, type OrderResponse } from '../api/orders'
import { Container } from '../components/layout/Container'
import { OrderReceipt } from '../components/account/OrderDetails'
import { useAuth } from '../hooks/useAuth'
import type { ShippingInformation } from '../types/checkout'

export interface ConfirmedOrder {
  order: OrderResponse
  shipping?: ShippingInformation
  guestToken?: string
}

export function OrderConfirmationPage({ confirmation: existing }: { confirmation: ConfirmedOrder | null }) {
  const { user, status } = useAuth()
  const [params] = useSearchParams()
  const id = existing?.order.id ?? (user ? params.get('order') : null)
  const proof = existing?.guestToken
  const [result, setResult] = useState<{ id: string; identity: string; order?: OrderDetail }>()
  const identity = user?.id ?? 'guest'
  const current = result?.id === id && result.identity === identity ? result : undefined
  const canLoad = authorizedOrdersEnabled && status === 'ready' && Boolean(id && (user || proof))
  useEffect(() => {
    if (!canLoad || !id) return
    const controller = new AbortController()
    ordersApi.detail(id, proof ? { kind: 'guest', token: proof } : customerOrderAuthorization(), controller.signal)
      .then(order => { if (!controller.signal.aborted) setResult({ id, identity, order }) })
      .catch(() => { if (!controller.signal.aborted) setResult({ id, identity }) })
    return () => controller.abort()
  }, [canLoad, id, identity, proof])
  const confirmation = current?.order?.status === 'PAID'
    ? { order: current.order, shipping: current.order.shipping }
    : current?.order ? null : existing
  const shipping = confirmation?.shipping
  return <Container className="page-space">
    <div className="confirmation">
      <div className="catalog-intro text-center">
        <span className="confirmation-icon">{confirmation ? <Check size={29} /> : <ClipboardList size={29} />}</span>
        <h1>{confirmation ? 'Order confirmed' : 'No confirmation to display'}</h1>
        <p className="text-muted">{confirmation ? 'Your order was placed successfully. Payment was simulated and no money was charged.'
          : user ? 'Open your order history to check the current status of an order placed while signed in.'
            : 'Guest confirmation is available immediately after checkout. Keep your order reference if you need help finding it later.'}</p>
      </div>
      {canLoad && !current && <p role="status">Checking confirmation…</p>}
      {canLoad && current && !current.order && <p role="alert">Could not refresh order details.</p>}
      {confirmation && <section className="portal-panel portal-tile">
        <OrderReceipt order={confirmation.order} />
        {shipping && <div className="mt-5">
          <h3 className="font-bold">Shipping address</h3>
          <address className="not-italic break-words">{shipping.firstName} {shipping.lastName}<br />
            {shipping.address}<br />{shipping.city} {shipping.postalCode}<br />{shipping.country}
          </address>
        </div>}
      </section>}
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to="/products" className="button button-primary">Continue shopping</Link>
        {user && <Link to="/account/orders" className="button button-secondary">View my orders</Link>}
        {!confirmation && <Link to="/checkout" className="button button-secondary">Return to checkout</Link>}
      </div>
    </div>
  </Container>
}
