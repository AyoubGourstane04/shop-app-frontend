import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { LoginForm } from '../components/auth/LoginForm'
import { RegisterForm } from '../components/auth/RegisterForm'
import { Container } from '../components/layout/Container'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useAuth } from '../hooks/useAuth'
import type { AuthResult, LoginCredentials } from '../types/auth'

interface AuthCardProps {
  title: string
  subtitle: string
  children: ReactNode
  wide?: boolean
}

function AuthCard({ title, subtitle, children, wide }: AuthCardProps) {
  return <Container className="page-space">
    <section className={`auth-card portal-panel ${wide ? 'auth-card-wide' : ''}`}>
      <header className="auth-heading">
        <Link to="/" className="wordmark">Form <i>&amp;</i> Field<span>.</span></Link>
        <h1>{title}</h1>
        <p className="text-muted">{subtitle}</p>
      </header>
      {children}
    </section>
  </Container>
}

function useAuthSubmission() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function submit(action: () => Promise<AuthResult>) {
    if (pending) return
    setError('')
    setPending(true)
    try {
      const result = await action()
      if (!result.success) setError(result.error ?? 'Please try again.')
    } catch {
      setError('The request could not be completed. Please try again.')
    } finally {
      setPending(false)
    }
  }
  return { pending, error, setError, submit }
}

export function LoginPage() {
  const auth = useAuth()
  const { state } = useLocation()
  const { pending, error, setError, submit } = useAuthSubmission()
  const [credentials, setCredentials] = useState<LoginCredentials>({ email: '', password: '' })

  if (auth.status === 'loading') return <Container className='page-space'><p role='status'>Checking your session…</p></Container>

  if (auth.isAuthenticated) {
    const next = state?.from
    const allowed = typeof next === 'string' && (/^\/(account|admin)(\/|$)/.test(next) || next === '/checkout')
    const destination = allowed ? next : auth.role === 'ADMIN' ? '/admin' : '/account'
    return <Navigate to={destination} replace />
  }

  return <AuthCard title="Welcome back" subtitle="Sign in to access your orders and saved details.">
    {state?.passwordChanged === true && <p role="status" className="mb-4">Your password was changed. Sign in with your new password.</p>}
    <LoginForm credentials={credentials} pending={pending} error={error}
      onChange={value => { setError(''); setCredentials(value) }}
      onSubmit={value => void submit(() => auth.login(value))} />
  </AuthCard>
}

export function RegisterPage() {
  const auth = useAuth()
  const { pending, error, submit } = useAuthSubmission()
  const [terms, setTerms] = useState(false)

  if (auth.status === 'loading') return <Container className='page-space'><p role='status'>Checking your session…</p></Container>

  if (auth.isAuthenticated) return <Navigate to={auth.role === 'ADMIN' ? '/admin' : '/account'} replace />

  return <AuthCard wide title="Create an account" subtitle="Join Form & Field for order history and faster checkout.">
    <RegisterForm pending={pending} error={error} onTerms={() => setTerms(true)}
      onSubmit={data => void submit(() => auth.register(data))} />
    <Modal id="registration-terms" title="Terms & Conditions" open={terms} onClose={() => setTerms(false)}>
      <p className="text-muted">Use sample contact details and a password you do not use elsewhere. Orders and account details are saved by the store. Payments are simulated.</p>
      <Button className="mt-4" onClick={() => setTerms(false)}>Close</Button>
    </Modal>
  </AuthCard>
}
