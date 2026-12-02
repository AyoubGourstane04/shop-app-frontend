import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { passwordChangesEnabled, profileEditingEnabled, type ProfilePatch } from '../../api/auth'
import { useAuth } from '../../hooks/useAuth'
import type { UserProfile } from '../../types/user'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

export function AccountSettings({ user }: { user: UserProfile }) {
  return <div className="portal-fields">
    <section className="portal-panel portal-tile portal-fields" aria-labelledby="profile-settings-title">
      <h2 id="profile-settings-title">Personal profile</h2>
      <dl className="portal-fields">
        <div><dt className="font-bold">Email</dt><dd className="break-all">{user.email}</dd></div>
        <div><dt className="font-bold">Role</dt><dd>{user.role}</dd></div>
      </dl>
      {profileEditingEnabled ? <ProfileForm user={user} /> : <>
        <p>{user.firstName} {user.lastName} · {user.phone || 'No phone provided'}</p>
        <p className="text-muted">Profile editing is disabled pending verification.</p>
      </>}
    </section>
    <section className="portal-panel portal-tile portal-fields" aria-labelledby="password-settings-title">
      <h2 id="password-settings-title">Change password</h2>
      {passwordChangesEnabled ? <PasswordForm /> : <p className="text-muted">Password changes are disabled pending verification.</p>}
    </section>
  </div>
}

function ProfileForm({ user }: { user: UserProfile }) {
  const { updateProfile } = useAuth()
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>()
  const pending = useRef(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const fields = new FormData(event.currentTarget)
    const firstName = String(fields.get('firstName') ?? '').trim()
    const lastName = String(fields.get('lastName') ?? '').trim()
    const phone = String(fields.get('phone') ?? '').trim() || null
    if (!firstName || !lastName || firstName.length > 100 || lastName.length > 100 || (phone?.length ?? 0) > 30) {
      setFeedback({ error: true, message: 'Enter valid names and a phone number of at most 30 characters.' })
      return
    }
    const changes: ProfilePatch = {}
    if (firstName !== user.firstName) changes.firstName = firstName
    if (lastName !== user.lastName) changes.lastName = lastName
    if (phone !== (user.phone ?? null)) changes.phone = phone
    if (Object.keys(changes).length === 0) {
      setFeedback({ error: false, message: 'No changes to save.' })
      return
    }
    pending.current = true
    setBusy(true)
    setFeedback(undefined)
    try {
      await updateProfile(changes)
      setFeedback({ error: false, message: 'Profile updated.' })
    } catch (error) {
      setFeedback({ error: true, message: error instanceof Error ? error.message : 'Could not update your profile.' })
    } finally { pending.current = false; setBusy(false) }
  }

  return <form onSubmit={save} className="portal-fields">
    <fieldset className="portal-fields min-w-0" disabled={busy} key={JSON.stringify([user.firstName, user.lastName, user.phone])}>
      <Input id="profile-first-name" name="firstName" label="First name" defaultValue={user.firstName} maxLength={100} autoComplete="given-name" required />
      <Input id="profile-last-name" name="lastName" label="Last name" defaultValue={user.lastName} maxLength={100} autoComplete="family-name" required />
      <Input id="profile-phone" name="phone" label="Phone (optional)" type="tel" defaultValue={user.phone ?? ''} maxLength={30} autoComplete="tel" />
      <Button type="submit" className="justify-self-start">{busy ? 'Saving…' : 'Save profile'}</Button>
    </fieldset>
    {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
  </form>
}

function PasswordForm() {
  const { changePassword } = useAuth()
  const navigate = useNavigate()
  const pending = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const fields = new FormData(event.currentTarget)
    const currentPassword = String(fields.get('currentPassword') ?? '')
    const newPassword = String(fields.get('newPassword') ?? '')
    const confirmation = String(fields.get('confirmation') ?? '')
    const encoder = new TextEncoder()
    if (!currentPassword.trim() || !newPassword.trim() || newPassword.length < 8) {
      return setError('Enter your current password and a new password of at least 8 characters.')
    }
    if (encoder.encode(currentPassword).length > 72 || encoder.encode(newPassword).length > 72) {
      return setError('Passwords must be at most 72 UTF-8 bytes.')
    }
    if (currentPassword === newPassword) return setError('Choose a different password.')
    if (newPassword !== confirmation) return setError('The new passwords do not match.')
    pending.current = true
    setBusy(true)
    setError('')
    try {
      await changePassword({ currentPassword, newPassword })
      navigate('/login', { replace: true, state: { passwordChanged: true } })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not change your password.')
    } finally { pending.current = false; setBusy(false) }
  }

  return <form onSubmit={save} className="portal-fields">
    <fieldset disabled={busy} className="portal-fields min-w-0">
      <Input id="password-current" name="currentPassword" label="Current password" type="password" autoComplete="current-password" required />
      <Input id="password-new" name="newPassword" label="New password" type="password" autoComplete="new-password" minLength={8} required />
      <Input id="password-confirm" name="confirmation" label="Confirm new password" type="password" autoComplete="new-password" minLength={8} required />
      <p className="text-muted">Changing your password signs you out on all devices.</p>
      <Button type="submit" className="justify-self-start">{busy ? 'Changing password…' : 'Change password'}</Button>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </form>
}
