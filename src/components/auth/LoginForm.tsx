import { useState, type FormEventHandler } from 'react'
import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LoginCredentials } from '../../types/auth'
import type { UserRole } from '../../types/user'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface LoginFormProps {
  credentials: LoginCredentials
  error: string
  pending: boolean
  onChange: (credentials: LoginCredentials) => void
  onDemo: (role: UserRole) => void
  onForgot: () => void
  onSubmit: (credentials: LoginCredentials, remember: boolean) => void
}

export function LoginForm({ credentials, error, pending, onChange, onDemo, onForgot, onSubmit }: LoginFormProps) {
  const [visible, setVisible] = useState(false)
  const [remember, setRemember] = useState(false)
  const submit: FormEventHandler = event => {
    event.preventDefault()
    if (!pending) onSubmit(credentials, remember)
  }

  return <>
    <form onSubmit={submit}>
      <fieldset className="portal-fields" disabled={pending}>
        <Input id="login-email" type="email" label="Email address" autoComplete="username" required value={credentials.email}
          onChange={event => onChange({ ...credentials, email: event.target.value })} />
        <div className="password-field">
          <Input id="login-password" label="Password" type={visible ? 'text' : 'password'} autoComplete="current-password" required
            value={credentials.password} onChange={event => onChange({ ...credentials, password: event.target.value })} />
          <Button variant="icon" aria-label={visible ? 'Hide password' : 'Show password'} aria-controls="login-password"
            onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <label className="check-label"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />Remember me</label>
          <Button variant="icon" className="text-link px-1 text-sm" onClick={onForgot}>Forgot password?</Button>
        </div>
        {error && <p className="form-feedback" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending && <LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" />}{pending ? 'Signing in…' : 'Sign in'}</Button>
      </fieldset>
    </form>
    <div className="demo-options">
      <p className="text-muted text-sm">Fill in demo credentials</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={pending} onClick={() => onDemo('CUSTOMER')}>Customer demo</Button>
        <Button variant="secondary" disabled={pending} onClick={() => onDemo('ADMIN')}>Admin demo</Button>
      </div>
    </div>
    <p className="auth-footer">Don’t have an account? <Link to="/register" className="text-link font-bold">Create one</Link></p>
  </>
}
