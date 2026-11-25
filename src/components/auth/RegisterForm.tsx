import { useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { RegisterFormData } from '../../types/auth'
import { passwordHint, validOptionalPhone, validPassword } from '../../utils/validateAccount'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface RegisterFormProps {
  error: string
  pending: boolean
  onTerms: () => void
  onSubmit: (data: RegisterFormData) => void
}

export function RegisterForm({ error, pending, onTerms, onSubmit }: RegisterFormProps) {
  const [data, setData] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '' })
  const [confirmation, setConfirmation] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const change = (key: keyof typeof data, value: string) => setData(current => ({ ...current, [key]: value }))
  const phoneError = attempted && !validOptionalPhone(data.phone) ? 'Enter a valid phone number.' : undefined
  const confirmationError = (confirmation || attempted) && confirmation !== data.password ? 'Passwords must match.' : undefined

  return <>
    <form onSubmit={event => {
      event.preventDefault()
      setAttempted(true)
      if (!pending && accepted && validPassword(data.password) && confirmation === data.password && validOptionalPhone(data.phone)) onSubmit(data)
    }}>
      <fieldset className="portal-fields" disabled={pending}>
        <div className="portal-form-grid">
          <Input id="register-first" label="First name" autoComplete="given-name" required value={data.firstName} onChange={event => change('firstName', event.target.value)} />
          <Input id="register-last" label="Last name" autoComplete="family-name" required value={data.lastName} onChange={event => change('lastName', event.target.value)} />
          <Input id="register-email" label="Email address" type="email" autoComplete="email" required value={data.email} onChange={event => change('email', event.target.value)} />
          <Input id="register-phone" label="Phone number (optional)" type="tel" autoComplete="tel" value={data.phone} error={phoneError} onChange={event => change('phone', event.target.value)} />
          <Input id="register-password" label="Password" type="password" autoComplete="new-password" required aria-describedby="password-hint"
            value={data.password} onChange={event => change('password', event.target.value)} />
          <Input id="register-confirm" label="Confirm password" type="password" autoComplete="new-password" required error={confirmationError}
            value={confirmation} onChange={event => setConfirmation(event.target.value)} />
        </div>
        <p id="password-hint" aria-live="polite" className={attempted && !validPassword(data.password) ? 'text-danger text-sm' : 'text-muted text-sm'}>
          {validPassword(data.password) ? 'Your password meets the requirements.' : passwordHint}
        </p>
        <div className="flex flex-wrap items-center gap-x-1">
          <label className="check-label"><input required type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />I accept the</label>
          <Button variant="icon" className="text-link px-1 text-sm" onClick={onTerms}>Terms &amp; Conditions</Button>
        </div>
        {error && <p className="form-feedback" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending && <LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" />}{pending ? 'Creating account…' : 'Create account'}</Button>
      </fieldset>
    </form>
    <p className="auth-footer">Already have an account? <Link to="/login" className="text-link font-bold">Sign in</Link></p>
  </>
}
