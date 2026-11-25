import { Link } from 'react-router-dom'
import { Layers3, PackageCheck, Shirt } from 'lucide-react'
import { ProductGrid, type PurchaseActions } from '../components/catalog/ProductGrid'
import { ProductImage } from '../components/catalog/ProductImage'
import { Container } from '../components/layout/Container'
import { categories } from '../mocks/categories'
import type { Product } from '../types/product'
import heroImage from '../assets/everyday-collection.jpg'

const values = [
  { icon: Shirt, title: 'Easy to wear', copy: 'Relaxed shapes and familiar fabrics for daily wear.' },
  { icon: Layers3, title: 'Made to layer', copy: 'Pieces that work together across seasons.' },
  { icon: PackageCheck, title: 'Straightforward shopping', copy: 'Clear prices and a simple checkout.' },
]

interface HomePageProps extends PurchaseActions { products: Product[] }

export function HomePage({ products, ...actions }: HomePageProps) {
  const featured = products.filter(product => product.featured)
  return <>
    <Container>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">The everyday collection</p>
          <h1>Good clothes.<br /><em>Every day.</em></h1>
          <p>Considered essentials for wherever the day takes you.</p>
          <Link to="/products" className="button button-primary self-start">Shop the collection</Link>
        </div>
        <div className="hero-photo">
          <ProductImage src={heroImage} alt="Everyday clothes in neutral tones hanging on a wooden rail" eager />
        </div>
      </section>
      <section className="store-section" aria-labelledby="featured-heading">
        <div className="section-heading"><h2 id="featured-heading">The everyday edit</h2><Link to="/products" className="text-link font-bold">View all products</Link></div>
        <ProductGrid {...actions} products={featured} categories={categories} />
      </section>
      <section className="store-section" aria-labelledby="category-heading">
        <div className="section-heading"><h2 id="category-heading">Shop by category</h2></div>
        <div className="category-grid">
          {categories.map(category => {
            const product = featured.find(item => item.categoryId === category.id)
            return <Link to={`/products?category=${category.slug}`} key={category.id} className="category-tile">
              {product && <div className="product-photo"><ProductImage src={product.imageUrl} alt="" /></div>}
              <h3>{category.name}</h3>
            </Link>
          })}
        </div>
      </section>
      <section className="values-panel" aria-label="What to expect from Form and Field">
        {values.map(({ icon: Icon, title, copy }) => <div key={title}><Icon size={25} aria-hidden="true" /><h3 className="mt-3 font-extrabold">{title}</h3><p className="text-muted mt-1 text-sm">{copy}</p></div>)}
      </section>
    </Container>
  </>
}
