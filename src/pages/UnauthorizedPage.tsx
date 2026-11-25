import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Container } from '../components/layout/Container'

export function UnauthorizedPage() {
  return <Container className="page-space">
    <section className="auth-card portal-panel text-center">
      <ShieldAlert size={28} className="mx-auto mb-4" aria-hidden="true" />
      <p className="eyebrow">403</p>
      <h1 className="mb-3">Access restricted</h1>
      <p className="text-muted">The admin dashboard is available to administrator accounts.</p>
      <Link to="/" className="button button-primary mt-5">Back to storefront</Link>
    </section>
  </Container>
}
