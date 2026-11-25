import type { ShippingInformation } from '../types/checkout'

export type ShippingErrors = Partial<Record<keyof ShippingInformation, string>>

export const emptyShipping: ShippingInformation = {
  firstName: '', lastName: '', email: '', phone: '', address: '', city: '', postalCode: '', country: '',
}

export function validateShipping(shipping: ShippingInformation): ShippingErrors {
  const errors: ShippingErrors = {}
  if (!shipping.firstName.trim()) errors.firstName = 'Enter your first name.'
  if (!shipping.lastName.trim()) errors.lastName = 'Enter your last name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shipping.email.trim())) errors.email = 'Enter a valid email address.'
  const digits = shipping.phone.replace(/\D/g, '').length
  if (!/^\+?[\d ().-]+$/.test(shipping.phone.trim()) || digits < 7 || digits > 15) errors.phone = 'Enter a valid phone number with 7 to 15 digits.'
  if (!shipping.address.trim()) errors.address = 'Enter your street address.'
  if (!shipping.city.trim()) errors.city = 'Enter your city.'
  if (!/^[\p{L}\p{N}][\p{L}\p{N} -]{0,11}$/u.test(shipping.postalCode.trim())) errors.postalCode = 'Enter a valid postal code using letters, numbers, spaces, or hyphens.'
  if (!shipping.country.trim()) errors.country = 'Enter your country.'
  return errors
}
