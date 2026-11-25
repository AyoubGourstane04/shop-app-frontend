import { Link } from 'react-router-dom'
import { Container } from './Container'

export function Footer() {
  return <footer className="site-footer">
    <Container>
      <div className="flex flex-wrap justify-between gap-8 py-10">
        <div><Link to="/" className="wordmark">Form <i>&amp;</i> Field<span>.</span></Link><p className="text-muted mt-3 text-sm">Considered clothing for everyday life.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-start gap-5 text-sm font-bold">
          <Link to="/products">Shop all</Link><Link to="/products?category=tops">Tops</Link><Link to="/products?category=bottoms">Bottoms</Link><Link to="/products?category=accessories">Accessories</Link>
        </nav>
      </div>
      <div className="footer-meta"><span>© {new Date().getFullYear()} Form &amp; Field</span><span>United States · USD</span></div>
    </Container>
  </footer>
}
