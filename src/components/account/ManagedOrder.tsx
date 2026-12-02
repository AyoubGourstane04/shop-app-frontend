import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/client'
import { ordersApi, type OrderAuthorization, type OrderDetail } from '../../api/orders'
import { OrderReceipt } from './OrderDetails'
import { Button } from '../ui/Button'

export function OrderFacts({ order }: { order: OrderDetail }) {
  const shipping = order.shipping
  return <>
    <OrderReceipt order={order} />
    <dl className="portal-fields mt-4">
      <div><dt className="font-bold">Customer</dt><dd>{order.guest ? 'Guest' : order.customer?.name ?? 'Unavailable'}</dd></div>
      <div><dt className="font-bold">Payment</dt><dd>{order.payment ? order.payment.status + ' · ' + order.payment.method : 'No payment recorded'}</dd></div>
      {order.status === 'PENDING' && order.expiresAt && <div><dt className="font-bold">Reservation expires</dt><dd>{new Date(order.expiresAt).toLocaleString()}</dd></div>}
    </dl>
    {shipping && <div className="mt-4"><h3 className="font-bold">Shipping address</h3>
      <address className="not-italic">{shipping.firstName} {shipping.lastName}<br />
        {shipping.address}<br />{shipping.city} {shipping.postalCode}<br />{shipping.country}<br />
        {shipping.email}<br />{shipping.phone}
      </address>
    </div>}
  </>
}

export function ManagedOrder({ load, authorization, onCancelled }: {
  load: (signal: AbortSignal) => Promise<OrderDetail>
  authorization?: () => OrderAuthorization
  onCancelled?: () => void
}) {
  const [order, setOrder] = useState<OrderDetail>()
  const [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const pending = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    load(controller.signal).then(result => {
      if (!controller.signal.aborted) { setOrder(result); setError('') }
    }).catch(error => {
      if (!controller.signal.aborted) {
        setOrder(undefined)
        setError(error instanceof ApiError && error.status === 404 ? 'Order unavailable.' : 'Could not load order details.')
      }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [load, revision])

  async function cancel() {
    if (!authorization || !order || order.status !== 'PENDING' || order.payment !== null ||
        pending.current || loading || !window.confirm('Cancel this order?')) return
    pending.current = true
    setBusy(true)
    setNotice('')
    try {
      const updated = await ordersApi.cancel(order.id, authorization())
      if (updated.status === 'CANCELLED') {
        setNotice('Order cancelled.')
        onCancelled?.()
      }
    } catch (error) {
      setNotice(error instanceof ApiError && error.status === 409
        ? 'The order state changed. Checking its current status.'
        : 'Cancellation could not be confirmed. Checking current status.')
    } finally {
      setLoading(true)
      setRevision(value => value + 1)
      pending.current = false
      setBusy(false)
    }
  }

  return <>
    {loading && <p role="status">Loading order details…</p>}
    {notice && <p role="status" className="mt-3">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {order && <OrderFacts order={order} />}
    <div className="mt-4 flex flex-wrap gap-3">
      <Button variant="secondary" disabled={loading || busy} onClick={() => setRevision(value => value + 1)}>Refresh order</Button>
      {authorization && order?.status === 'PENDING' && order.payment === null &&
        <Button variant="secondary" disabled={busy || loading} onClick={() => void cancel()}>{busy ? 'Cancelling…' : 'Cancel order'}</Button>}
    </div>
  </>
}
