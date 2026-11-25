import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LoaderCircle, ShoppingBag } from 'lucide-react'
import { CheckoutForm } from '../components/checkout/CheckoutForm'
import { OrderSummary } from '../components/checkout/OrderSummary'
import { Container } from '../components/layout/Container'
import { Button } from '../components/ui/Button'
import { useCart } from '../hooks/useCart'
import type { CheckoutFormData, ShippingInformation } from '../types/checkout'
import type { PortalOrder } from '../types/portal'
import type { UserProfile } from '../types/user'
import { emptyShipping, validateShipping, type ShippingErrors } from '../utils/validateShipping'

interface CheckoutPageProps {
  user: UserProfile | null
  onComplete: (order: PortalOrder) => void
  onProcessingChange: (processing: boolean) => void
}

export function CheckoutPage({ user, onComplete, onProcessingChange }: CheckoutPageProps) {
  const cart = useCart()
  const navigate = useNavigate()
  const [data, setData] = useState<CheckoutFormData>(() => ({
    shipping: user?.role === 'CUSTOMER'
      ? { ...emptyShipping, firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone ?? '' }
      : emptyShipping,
    paymentMethod: 'CREDIT_CARD',
  }))
  const [touched, setTouched] = useState<Partial<Record<keyof ShippingInformation, boolean>>>({})
  const [processing, setProcessing] = useState(false)
  const [failed, setFailed] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const errors = validateShipping(data.shipping)
  const visibleErrors: ShippingErrors = {}
  for (const key of Object.keys(touched) as (keyof ShippingInformation)[]) {
    if (errors[key]) visibleErrors[key] = errors[key]
  }
  const valid = Object.keys(errors).length === 0

  useEffect(() => () => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current)
      onProcessingChange(false)
    }
  }, [onProcessingChange])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (timer.current !== undefined || !valid || cart.items.length === 0) return
    setFailed(false)
    setProcessing(true)
    onProcessingChange(true)
    timer.current = window.setTimeout(() => {
      timer.current = undefined
      onProcessingChange(false)
      setProcessing(false)
      if (data.paymentMethod === 'FAIL_CARD') {
        setFailed(true)
        return
      }
      onComplete({ reference: `FF-${crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase()}`, items: cart.items, summary: cart.summary,
        customerId: user?.id ?? null, date: new Date().toISOString(), status: 'PAID', shipping: { ...data.shipping },
      })
      cart.clear()
      navigate('/order-confirmation', { replace: true })
    }, 800)
  }

  const signInPrompt = !user && <p className="checkout-signin">Already have an account? <Link to="/login" state={{ from: '/checkout' }} className="text-link font-bold">Sign in for faster checkout</Link></p>

  if (cart.items.length === 0) return <Container className="page-space">
    <div className="catalog-intro text-center"><ShoppingBag className="mx-auto mb-3" size={30} /><h1>Your bag is empty</h1><p className="text-muted">Add a product to your bag to start checkout.</p><Link to="/products" className="button button-primary mt-5">Continue shopping</Link></div>
    {signInPrompt}
  </Container>

  return <Container className="page-space">
    <div className="checkout-intro"><p className="eyebrow">Mock checkout</p><h1>Checkout</h1><p className="text-muted">Place a sample order without a real charge.</p></div>
    {signInPrompt}
    <div className="checkout-layout">
      <CheckoutForm data={data} errors={visibleErrors} processing={processing}
        onShippingChange={(key, value) => setData(current => ({ ...current, shipping: { ...current.shipping, [key]: value } }))}
        onBlur={key => setTouched(current => ({ ...current, [key]: true }))}
        onPaymentChange={paymentMethod => { setFailed(false); setData(current => ({ ...current, paymentMethod })) }} onSubmit={submit} />
      <OrderSummary items={cart.items} summary={cart.summary} label="Subtotal">
        <div className="mt-5">
          {failed && <p role="alert" className="form-feedback mb-3">The simulated card was declined. Choose Credit card or PayPal to try again.</p>}
          <p id="submit-hint" role="status" className="text-muted mb-3 text-sm">{processing ? 'Processing your mock order…' : valid ? 'Your order total is the subtotal shown above.' : 'Complete all shipping fields to place your order.'}</p>
          <Button className="w-full" type="submit" form="checkout-form" aria-describedby="submit-hint" disabled={!valid || processing}>
            {processing && <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" />}{processing ? 'Placing order…' : 'Place order'}
          </Button>
        </div>
      </OrderSummary>
    </div>
  </Container>
}
