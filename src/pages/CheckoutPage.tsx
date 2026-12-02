import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LoaderCircle, ShoppingBag } from 'lucide-react'
import { ReservationTime } from '../components/checkout/ReservationTime'
import { ManagedOrder } from '../components/account/ManagedOrder'
import { CheckoutRecovery } from '../components/checkout/CheckoutRecovery'
import { CheckoutForm } from '../components/checkout/CheckoutForm'
import { OrderSummary } from '../components/checkout/OrderSummary'
import { Container } from '../components/layout/Container'
import { Button } from '../components/ui/Button'
import { useCart } from '../hooks/useCart'
import type { CheckoutFormData, ShippingInformation } from '../types/checkout'
import type { ConfirmedOrder } from './OrderConfirmationPage'
import type { UserProfile } from '../types/user'
import { emptyShipping, validateShipping, type ShippingErrors } from '../utils/validateShipping'
import { authorizedOrdersEnabled, localPaymentEnabled, ordersApi, payOrder, type OrderAuthorization, type CheckoutRequest, type OrderResponse } from '../api/orders'
import { minorUnits } from '../api/money'
import { clearRecovery, markRecovery, readRecovery } from '../utils/checkoutRecovery'
import { ApiError, getStoredToken } from '../api/client'
import type { CartItem, CartSummary } from '../types/cart'
import { formatCurrency } from '../utils/formatCurrency'

interface CheckoutPageProps {
  user: UserProfile | null
  activeCheckout: RefObject<CheckoutAttempt | null>
  onStockChanged: () => void
  onComplete: (order: ConfirmedOrder) => void
  onProcessingChange: (processing: boolean) => void
}

export type CheckoutAttempt = {
  identity: string
  inFlight: boolean
  guestToken?: string
  declinedTotal?: boolean
  checkoutKey: string
  paymentKey: string
  request: CheckoutRequest
  paymentMethod: CheckoutFormData['paymentMethod']
  order?: OrderResponse
  quotedSummary: CartSummary
  items: CartItem[]
  reviewedTotal?: boolean
  paymentSent?: boolean
}

export function CheckoutPage({ user, activeCheckout, onComplete, onProcessingChange, onStockChanged }: CheckoutPageProps) {
  const cart = useCart()
  const navigate = useNavigate()
  const identity = user?.id ?? 'guest'
  const currentAttempt = activeCheckout.current?.identity === identity ? activeCheckout.current : null
  const [data, setData] = useState<CheckoutFormData>(() => currentAttempt ? {
    shipping: currentAttempt.request.shipping,
    paymentMethod: currentAttempt.paymentMethod,
  } : ({
    shipping: user?.role === 'CUSTOMER'
      ? { ...emptyShipping, firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone ?? '' }
      : emptyShipping,
    paymentMethod: 'CARD',
  }))
  const [touched, setTouched] = useState<Partial<Record<keyof ShippingInformation, boolean>>>({})
  const [processing, setProcessing] = useState(false)
  const errors = validateShipping(data.shipping)
  const visibleErrors: ShippingErrors = {}
  for (const key of Object.keys(touched) as (keyof ShippingInformation)[]) {
    if (errors[key]) visibleErrors[key] = errors[key]
  }
  const valid = Object.keys(errors).length === 0

  const [sessionToken] = useState(getStoredToken)
  const [recovery, setRecovery] = useState(() => activeCheckout.current?.identity === identity ? null : readRecovery(identity))
  const active = useRef(false)
  useEffect(() => {
    active.current = true
    return () => { active.current = false; onProcessingChange(false) }
  }, [onProcessingChange])

  const [checkoutMessage, setCheckoutMessage] = useState('')
  const [updatedTotal, setUpdatedTotal] = useState<OrderResponse | null>(null)
  const currentOrderId = currentAttempt?.order?.id
  const currentGuestProof = currentAttempt?.guestToken
  const orderAuthorization = useCallback((): OrderAuthorization => sessionToken
    ? { kind: 'customer', jwt: sessionToken }
    : { kind: 'guest', token: currentGuestProof ?? '' }, [sessionToken, currentGuestProof])
  const loadCurrentOrder = useCallback((signal: AbortSignal) =>
    ordersApi.detail(currentOrderId ?? '', orderAuthorization(), signal), [currentOrderId, orderAuthorization])
  const canReplayPayment = import.meta.env.VITE_PAYMENT_REPLAY_ENABLED === 'true'

  function completeCheckout(order: OrderResponse, attempt: CheckoutAttempt) {
    onComplete({ order: { ...order, status: 'PAID' }, shipping: attempt.request.shipping, guestToken: attempt.guestToken })
    clearRecovery(identity)
    cart.clear()
    onStockChanged()
    navigate('/order-confirmation' + (authorizedOrdersEnabled && user ? '?order=' + encodeURIComponent(order.id) : ''), { replace: true })
  }

  async function placeOrder(acceptUpdatedTotal = false) {
    const jwt = getStoredToken()
    if (jwt !== sessionToken || Boolean(jwt) !== Boolean(user)) {
      setCheckoutMessage('Your session changed. Sign in again to continue this checkout.')
      return
    }
    if (!localPaymentEnabled || recovery !== null || activeCheckout.current?.inFlight) return
    if (!currentAttempt && (!valid || cart.items.length === 0)) return

    const attempt = currentAttempt ?? {
      identity,
      inFlight: false,
      checkoutKey: crypto.randomUUID(),
      paymentKey: crypto.randomUUID(),
      request: {
        currency: cart.summary.currency,
        items: cart.items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        shipping: Object.fromEntries(Object.entries(data.shipping).map(([field, value]) => [field, value.trim()])) as ShippingInformation,
      },
      items: cart.items,
      quotedSummary: cart.summary,
      paymentMethod: data.paymentMethod,
    }

    attempt.inFlight = true
    activeCheckout.current = attempt
    setCheckoutMessage('')
    setProcessing(true)
    onProcessingChange(true)

    function stillCurrent() {
      return active.current && activeCheckout.current === attempt && getStoredToken() === jwt
    }

    function resolveAttempt() {
      activeCheckout.current = null
      clearRecovery(identity)
      setUpdatedTotal(null)
    }

    try {
      if (!attempt.order) markRecovery(identity)
      let order = attempt.order
      // Replaying checkout reads the current server state and refreshes guest proof.
      if (!order || acceptUpdatedTotal || attempt.paymentSent || attempt.declinedTotal || order.status !== 'PENDING') {
        const knownOrder = order
        if (authorizedOrdersEnabled && knownOrder && (jwt || attempt.guestToken)) {
          try {
            order = await ordersApi.detail(knownOrder.id, jwt
              ? { kind: 'customer', jwt }
              : { kind: 'guest', token: attempt.guestToken ?? '' })
          } catch (error) {
            // A guest proof can expire. Replay the exact checkout to renew it.
            if (jwt || !(error instanceof ApiError) || error.status !== 404) throw error
            order = undefined
          }
        } else order = undefined
        if (!order) {
          const result = await ordersApi.checkout(attempt.request, attempt.checkoutKey, jwt)
          order = result.order
          attempt.guestToken = result.guestToken ?? undefined
        }
        if (knownOrder && knownOrder.id !== order.id) throw new Error('Checkout returned a different order.')
        attempt.order = order
        if (activeCheckout.current === attempt) markRecovery(identity, order.orderNumber)
      }
      if (!stillCurrent()) return

      if (order.status === 'PAID') {
        resolveAttempt()
        completeCheckout(order, attempt)
        return
      }
      if (order.status === 'CANCELLED') {
        resolveAttempt()
        setCheckoutMessage('This order was cancelled or its reservation expired. Start a new checkout to continue.')
        onStockChanged()
        return
      }
      if (order.status !== 'PENDING' || attempt.declinedTotal || (attempt.paymentSent && !canReplayPayment)) {
        setCheckoutMessage(attempt.declinedTotal
          ? 'The order is still pending. Check again after the reservation expires.'
          : 'The order is ' + order.status.toLowerCase() + '. Check its status again before placing another order.')
        return
      }

      const priceChanged = minorUnits(order.totalAmount) !== minorUnits(attempt.quotedSummary.subtotal) ||
        order.currency !== attempt.quotedSummary.currency
      if (priceChanged && !attempt.reviewedTotal) {
        if (!acceptUpdatedTotal) {
          setUpdatedTotal(order)
          return
        }
        attempt.reviewedTotal = true
        setUpdatedTotal(null)
      }

      if (!jwt && !attempt.guestToken) throw new ApiError(401, 'Guest proof is missing.')
      attempt.paymentSent = true
      const payment = await payOrder(order.id, attempt.paymentMethod, attempt.paymentKey, jwt
        ? { kind: 'customer', jwt }
        : { kind: 'guest', token: attempt.guestToken ?? '' })
      if (payment.orderId !== order.id || payment.currency !== order.currency ||
          minorUnits(payment.amount) !== minorUnits(order.totalAmount) || payment.paymentMethod !== attempt.paymentMethod) {
        throw new Error('Payment response did not match the order.')
      }
      if (!stillCurrent()) return
      if (payment.status === 'FAILED') {
        resolveAttempt()
        setCheckoutMessage('Payment was declined. Choose a payment method and try again.')
        onStockChanged()
      } else if (payment.status === 'SUCCESS') {
        resolveAttempt()
        completeCheckout(order, attempt)
      } else {
        setCheckoutMessage('Payment is pending. Check the order status before placing another order.')
      }
    } catch (error) {
      if (!stillCurrent()) return
      const status = error instanceof ApiError ? error.status : undefined
      const stockRejected = status === 409 && error instanceof ApiError &&
        (error.details as { title?: string } | null)?.title === 'Stock Unavailable'
      if (!attempt.order && error instanceof ApiError && (stockRejected || [400, 404, 422].includes(error.status))) {
        resolveAttempt()
        if (stockRejected) onStockChanged()
        setCheckoutMessage(stockRejected ? 'Stock changed. Review your bag before placing the order again.' : error.message)
      } else if (status === 401) {
        setCheckoutMessage(user ? 'Sign in again to continue this order.' : 'Guest authorization expired. Check the order status to refresh it.')
      } else if (attempt.order) {
        const message = status === 404 ? 'The order or payment authorization is unavailable.'
          : status === 409 ? 'The payment conflicts with the current order state.'
          : status === 503 ? 'The payment gateway is temporarily unavailable.'
          : 'Payment could not be confirmed.'
        setCheckoutMessage(message + ' Check the order status before starting another checkout.')
      } else {
        setCheckoutMessage('Checkout could not be confirmed. Retry to resume the same order attempt.')
      }
    } finally {
      attempt.inFlight = false
      if (active.current) {
        setProcessing(false)
        onProcessingChange(false)
      }
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!updatedTotal) void placeOrder()
  }

  const checkingOrder = currentAttempt?.order &&
    (currentAttempt.paymentSent || currentAttempt.declinedTotal || currentAttempt.order.status !== 'PENDING')
  const submitLabel = checkingOrder
    ? currentAttempt.paymentSent && canReplayPayment && !currentAttempt.declinedTotal ? 'Check payment' : 'Check order status'
    : currentAttempt ? 'Retry checkout' : 'Place order'
  const signInPrompt = !user && !currentAttempt && <p className="checkout-signin">Already have an account? <Link to="/login" state={{ from: '/checkout' }} className="text-link font-bold">Sign in for faster checkout</Link></p>

  if (recovery === undefined) return <Container className="page-space">
    <h1>Checkout</h1><p role="alert" className="mt-4">Allow browser session storage to continue to checkout.</p>
  </Container>

  if (recovery !== null) return <CheckoutRecovery reference={recovery} authenticated={Boolean(user)} onResolved={order => {
    clearRecovery(identity)
    setRecovery(null)
    if (order.status === 'PAID') {
      if (cart.items.length === order.items.length && order.items.every(line =>
        cart.items.some(item => item.product.id === line.productId && item.quantity === line.quantity))) cart.clear()
      onComplete({ order })
      navigate('/order-confirmation' + (authorizedOrdersEnabled && user ? '?order=' + encodeURIComponent(order.id) : ''), { replace: true })
    }
    onStockChanged()
  }} />

  if (cart.items.length === 0 && !currentAttempt) return <Container className="page-space">
    <div className="catalog-intro text-center"><ShoppingBag className="mx-auto mb-3" size={30} /><h1>Your bag is empty</h1><p className="text-muted">Add a product to your bag to start checkout.</p><Link to="/products" className="button button-primary mt-5">Continue shopping</Link></div>
    {signInPrompt}
  </Container>

  return <Container className="page-space">
    <div className="checkout-intro"><h1>Checkout</h1></div>
    {signInPrompt}
    {!localPaymentEnabled && <p role="status" className="form-feedback mb-4">Checkout is limited to local testing while payment ownership and replay are verified.</p>}
    <div className="checkout-layout">
      <CheckoutForm data={data} errors={visibleErrors} processing={processing || Boolean(currentAttempt)}
        onShippingChange={(key, value) => setData(current => ({ ...current, shipping: { ...current.shipping, [key]: value } }))}
        onBlur={key => setTouched(current => ({ ...current, [key]: true }))}
        onPaymentChange={paymentMethod => setData(current => ({ ...current, paymentMethod }))} onSubmit={submit} />
      <OrderSummary items={currentAttempt?.items ?? cart.items} summary={currentAttempt?.quotedSummary ?? cart.summary} label="Subtotal">
        <div className="mt-5">
          {authorizedOrdersEnabled && currentOrderId && currentAttempt?.declinedTotal &&
            (sessionToken || currentGuestProof) && <ManagedOrder load={loadCurrentOrder} authorization={orderAuthorization} onCancelled={() => {
              if (activeCheckout.current !== currentAttempt) return
              activeCheckout.current = null
              clearRecovery(identity)
              setCheckoutMessage('Order cancelled. You can start a new checkout.')
              onStockChanged()
            }} />}
          {currentAttempt?.order && <p className="mb-3 text-sm font-bold">Order reference {currentAttempt.order.orderNumber}</p>}
          {currentAttempt?.order?.expiresAt && <ReservationTime expiresAt={currentAttempt.order.expiresAt} />}
          {checkoutMessage && <p role="status" className="form-feedback mb-3">{checkoutMessage}</p>}
          {cart.stockCheckError && !currentAttempt && <p role="status" className="form-feedback mb-3">Some bag stock could not be verified. Stock is checked when the order is placed.</p>}
          {updatedTotal && <button type="button" className="text-link mb-3" disabled={processing} onClick={() => {
            setUpdatedTotal(null)
            if (currentAttempt) currentAttempt.declinedTotal = true
            setCheckoutMessage('Payment was not made. The reservation remains pending until the server releases it.')
          }}>Decline updated total</button>}
          {updatedTotal && <p role="status" className="mb-3">
            The order total changed to {formatCurrency(updatedTotal.totalAmount, updatedTotal.currency)}.
          </p>}
          {updatedTotal ? (
            <Button className="w-full" type="button" disabled={processing} onClick={() => void placeOrder(true)}>
              Accept updated total and pay
            </Button>
          ) : (
            <Button className="w-full" type="submit" form="checkout-form" disabled={!localPaymentEnabled || processing || (!valid && !currentAttempt)}>
              {processing && <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" />}
              {processing ? 'Processing order…' : submitLabel}
            </Button>
          )}
        </div>
      </OrderSummary>
    </div>
  </Container>
}
