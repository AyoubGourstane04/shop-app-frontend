import { useState } from 'react'
import type { AuthResult } from '../../types/auth'
import type { UserProfile } from '../../types/user'
import { passwordHint } from '../../utils/validateAccount'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface ProfileFormProps {
  user: UserProfile
  onUpdateProfile: (updates: Partial<UserProfile>) => AuthResult
  onChangePassword: (current: string, next: string) => AuthResult
  onNotice: (message: string) => void
}

export function ProfileForm({ user, onUpdateProfile, onChangePassword, onNotice }: ProfileFormProps) {
  const [details, setDetails] = useState({ firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone ?? '' })
  const [profileError, setProfileError] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const update = (key: keyof typeof details, value: string) => setDetails(data => ({ ...data, [key]: value }))

  return <div className="portal-fields">
    <form className="portal-panel portal-tile portal-fields" onSubmit={event => {
      event.preventDefault()
      const result = onUpdateProfile(details)
      setProfileError(result.error ?? '')
      if (result.success) onNotice('Your profile was saved.')
    }}>
      <div className="portal-form-grid">
        <Input id="profile-first" label="First name" required autoComplete="given-name" value={details.firstName} onChange={event => update('firstName', event.target.value)} />
        <Input id="profile-last" label="Last name" required autoComplete="family-name" value={details.lastName} onChange={event => update('lastName', event.target.value)} />
        <Input id="profile-email" label="Email address" required type="email" autoComplete="email" value={details.email} onChange={event => update('email', event.target.value)} />
        <Input id="profile-phone" label="Phone number (optional)" type="tel" autoComplete="tel" value={details.phone} onChange={event => update('phone', event.target.value)} />
      </div>
      {profileError && <p className="form-feedback" role="alert">{profileError}</p>}
      <Button type="submit" className="justify-self-start">Save changes</Button>
    </form>
    <details className="portal-panel portal-tile">
      <summary className="cursor-pointer font-extrabold">Change password</summary>
      <form className="portal-fields mt-4" onSubmit={event => {
        event.preventDefault()
        if (next !== confirmation) { setPasswordError('Passwords must match.'); return }
        const result = onChangePassword(current, next)
        setPasswordError(result.error ?? '')
        if (result.success) {
          setCurrent(''); setNext(''); setConfirmation('')
          onNotice('Your demo password was changed.')
        }
      }}>
        <Input id="current-password" label="Current password" type="password" autoComplete="current-password" required value={current} onChange={event => setCurrent(event.target.value)} />
        <div className="portal-form-grid">
          <Input id="next-password" label="New password" type="password" autoComplete="new-password" required value={next} onChange={event => setNext(event.target.value)} aria-describedby="new-password-hint" />
          <Input id="confirm-password" label="Confirm new password" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} />
        </div>
        <p id="new-password-hint" className="text-muted text-sm">{passwordHint}</p>
        {passwordError && <p className="form-feedback" role="alert">{passwordError}</p>}
        <Button type="submit" variant="secondary" className="justify-self-start">Update password</Button>
      </form>
    </details>
  </div>
}
