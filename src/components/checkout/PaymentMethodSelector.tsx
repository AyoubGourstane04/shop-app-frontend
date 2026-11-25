import { CreditCard, FlaskConical, Wallet } from 'lucide-react'
import type { PaymentMethod } from '../../types/checkout'

const methods = [
  { value: 'CREDIT_CARD', label: 'Credit card', icon: CreditCard },
  { value: 'PAYPAL', label: 'PayPal', icon: Wallet },
  { value: 'FAIL_CARD', label: 'Test declined card', icon: FlaskConical },
] as const

interface PaymentMethodSelectorProps { value: PaymentMethod; onChange: (value: PaymentMethod) => void }

export function PaymentMethodSelector({ value, onChange }: PaymentMethodSelectorProps) {
  return <fieldset className="checkout-section" aria-describedby="payment-hint">
    <legend>Payment method</legend>
    <p id="payment-hint" className="text-muted mb-4 text-sm">Choose a simulated payment method. No payment details are collected.</p>
    <div className="grid gap-2">
      {methods.map(({ value: method, label, icon: Icon }) => <label className="payment-option" key={method}>
        <input type="radio" checked={value === method} name="payment" value={method} onChange={() => onChange(method)} />
        <Icon size={19} aria-hidden="true" /><span>{label}</span>
      </label>)}
    </div>
  </fieldset>
}
