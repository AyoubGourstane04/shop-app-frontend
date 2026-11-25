import { Link } from 'react-router-dom'
import { Container } from '../components/layout/Container'

interface NotFoundPageProps { product?: boolean }

export function NotFoundPage({ product }: NotFoundPageProps) {
  return <Container className="page-space">
    <div className="catalog-intro mx-auto max-w-3xl text-center">
      <p className="eyebrow">404</p>
      <h1>{product ? 'Product unavailable' : 'Page not found'}</h1>
      <p className="text-muted">{product ? 'This piece is no longer available to view.' : 'The page may have moved or the address may be incomplete.'}</p>
      <Link className="button button-primary mt-4" to={product ? '/products' : '/'}>{product ? 'Browse the collection' : 'Back to the storefront'}</Link>
    </div>
  </Container>
}
