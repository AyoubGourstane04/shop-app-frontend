import { useState, type FormEventHandler } from 'react'
import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LoginCredentials } from '../../types/auth'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface LoginFormProps {
  credentials: LoginCredentials
  error: string
  pending: boolean
  onChange: (credentials: LoginCredentials) => void
  onSubmit: (credentials: LoginCredentials) => void
}

export function LoginForm({ credentials, error, pending, onChange, onSubmit }: LoginFormProps) {
  const [visible, setVisible] = useState(false)
  const submit: FormEventHandler = event => {
    event.preventDefault()
    if (!pending) onSubmit(credentials)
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
        {error && <p className="form-feedback" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending && <LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" />}{pending ? 'Signing in…' : 'Sign in'}</Button>
      </fieldset>
    </form>
    <p className="auth-footer">Don’t have an account? <Link to="/register" className="text-link font-bold">Create one</Link></p>
  </>
}
