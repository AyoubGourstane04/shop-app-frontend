import type { FormEventHandler } from 'react'
import type { CheckoutFormData, PaymentMethod, ShippingInformation } from '../../types/checkout'
import type { ShippingErrors } from '../../utils/validateShipping'
import { ShippingFields } from './ShippingFields'
import { PaymentMethodSelector } from './PaymentMethodSelector'

interface CheckoutFormProps {
  data: CheckoutFormData
  errors: ShippingErrors
  processing: boolean
  onShippingChange: (key: keyof ShippingInformation, value: string) => void
  onBlur: (key: keyof ShippingInformation) => void
  onPaymentChange: (payment: PaymentMethod) => void
  onSubmit: FormEventHandler<HTMLFormElement>
}

export function CheckoutForm({ data, errors, processing, onShippingChange, onBlur, onPaymentChange, onSubmit }: CheckoutFormProps) {
  return <form id="checkout-form" noValidate onSubmit={onSubmit}>
    <fieldset disabled={processing} className="grid min-w-0 gap-6">
      <fieldset className="checkout-section">
        <legend>Shipping information</legend>
        <p className="text-muted mb-4 text-sm">All fields are required. Use sample contact information for this mock order.</p>
        <ShippingFields shipping={data.shipping} errors={errors} onBlur={onBlur} onChange={onShippingChange} />
      </fieldset>
      <PaymentMethodSelector value={data.paymentMethod} onChange={onPaymentChange} />
    </fieldset>
  </form>
}
