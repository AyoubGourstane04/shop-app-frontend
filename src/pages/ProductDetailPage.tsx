import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { ProductGallery } from '../components/catalog/ProductGallery'
import { ProductGrid, type PurchaseActions } from '../components/catalog/ProductGrid'
import { Container } from '../components/layout/Container'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Quantity } from '../components/ui/Quantity'
import { categories } from '../mocks/categories'
import type { Product } from '../types/product'
import { formatCurrency } from '../utils/formatCurrency'
import { NotFoundPage } from './NotFoundPage'
import { inventoryApi } from '../api/inventory'

interface ProductDetailPageProps extends PurchaseActions { products: Product[] }
interface ProductDetailProps extends ProductDetailPageProps { product: Product }

function ProductDetail({ product, products, ...actions }: ProductDetailProps) {
  const [active, setActive] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const category = categories.find(item => item.id === product.categoryId)
  const max = actions.available(product)
  const selectedQuantity = Math.min(quantity, Math.max(1, max))
  const related = products.filter(item => item.id !== product.id && item.categoryId === product.categoryId)

  const [liveStock, setLiveStock] = useState<number | undefined>(product.stock)

  useEffect(() => {
    inventoryApi.getStock(product.id).then(stock => {
      setLiveStock(stock)
    })
  }, [product.id])

  const stock = liveStock ?? product.stock
  const availability = stock === 0 ? 'Sold out' : stock !== undefined && stock <= 3 ? `Only ${stock} left` : 'In stock'
  return <Container className="page-space">
    <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="Breadcrumb">
      <Link to="/products" className="text-link">Shop all</Link>
      {category && <><span aria-hidden="true">/</span><Link to={`/products?category=${category.slug}`} className="text-link">{category.name}</Link></>}
      <span aria-hidden="true">/</span><span aria-current="page">{product.name}</span>
    </nav>
    <div className="detail-layout">
      <ProductGallery name={product.name} images={[product.imageUrl, ...(product.images ?? [])]} active={active} onSelect={setActive} />
      <section className="detail-copy" aria-labelledby="product-title">
        <p className="eyebrow text-muted">{category?.name}</p>
        <h1 id="product-title">{product.name}</h1>
        <p className="text-2xl font-extrabold">{formatCurrency(product.price, product.currency)}</p>
        <div><Badge>{availability}</Badge></div>
        <p className="text-muted leading-relaxed">{product.description}</p>
        <p className="text-muted text-sm">SKU {product.sku}</p>
        <div className="flex flex-wrap items-center gap-3">
          {max > 0 && <Quantity value={selectedQuantity} max={max} label="quantity" onChange={setQuantity} />}
          <Button disabled={max <= 0} onClick={() => actions.onAdd(product, selectedQuantity)} className="flex-1"><ShoppingBag size={17} />{max > 0 ? 'Add to bag' : stock === 0 ? 'Sold out' : 'Stock limit reached'}</Button>
        </div>
      </section>
    </div>
    {related.length > 0 && <section className="store-section" aria-labelledby="related-heading"><div className="section-heading"><h2 id="related-heading">You may also like</h2></div><ProductGrid {...actions} products={related} categories={categories} /></section>}
  </Container>
}

export function ProductDetailPage({ products, ...actions }: ProductDetailPageProps) {
  const { id } = useParams()
  const product = products.find(item => item.id === id)
  return product ? <ProductDetail key={product.id} product={product} products={products} {...actions} /> : <NotFoundPage product />
}
