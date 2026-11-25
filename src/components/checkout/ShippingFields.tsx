import type { InputHTMLAttributes } from 'react'
import type { ShippingInformation } from '../../types/checkout'
import type { ShippingErrors } from '../../utils/validateShipping'
import { Input } from '../ui/Input'

interface ShippingField {
  key: keyof ShippingInformation
  label: string
  autoComplete: string
  type?: string
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']
  full?: boolean
}

const fields: ShippingField[] = [
  { key: 'firstName', label: 'First name', autoComplete: 'given-name' },
  { key: 'lastName', label: 'Last name', autoComplete: 'family-name' },
  { key: 'email', label: 'Email address', autoComplete: 'email', type: 'email' },
  { key: 'phone', label: 'Phone number', autoComplete: 'tel', type: 'tel' },
  { key: 'address', label: 'Street address', autoComplete: 'street-address', full: true },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
  { key: 'country', label: 'Country', autoComplete: 'country-name', full: true },
]

interface ShippingFieldsProps {
  shipping: ShippingInformation
  errors: ShippingErrors
  onChange: (key: keyof ShippingInformation, value: string) => void
  onBlur?: (key: keyof ShippingInformation) => void
  prefix?: string
}

export function ShippingFields({ shipping, errors, onChange, onBlur, prefix = '' }: ShippingFieldsProps) {
  return <div className="shipping-fields">
    {fields.map(({ key, label, full, ...props }) => <Input key={key} id={prefix + key} name={key} label={label} {...props}
      className={full ? 'shipping-full' : ''} required value={shipping[key]} error={errors[key]}
      onBlur={() => onBlur?.(key)} onChange={event => onChange(key, event.target.value)} />)}
  </div>
}
