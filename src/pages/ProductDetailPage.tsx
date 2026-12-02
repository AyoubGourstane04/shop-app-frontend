import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import { ProductGallery } from '../components/catalog/ProductGallery'
import { ProductGrid, type PurchaseActions } from '../components/catalog/ProductGrid'
import { Container } from '../components/layout/Container'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Quantity } from '../components/ui/Quantity'
import { categories } from '../data/categories'
import type { Product } from '../types/product'
import { formatCurrency } from '../utils/formatCurrency'
import { NotFoundPage } from './NotFoundPage'
import { catalogApi } from '../api/catalog'
import { ApiError } from '../api/client'
import { inventoryApi } from '../api/inventory'

interface ProductDetailPageProps extends PurchaseActions { products: Product[] }
interface ProductDetailProps extends ProductDetailPageProps { product: Product }

function ProductDetail({ product, products, ...actions }: ProductDetailProps) {
  const [active, setActive] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const category = categories.find(item => item.id === product.categoryId)
  const related = products.filter(item => item.id !== product.id && item.categoryId === product.categoryId)
  const [stock, setStock] = useState<number>()
  const [stockLoading, setStockLoading] = useState(true)

  useEffect(() => {
    let active = true
    inventoryApi.getStock(product.id).then(
      quantity => { if (active) setStock(quantity) },
      () => { if (active) setStock(undefined) },
    ).finally(() => { if (active) setStockLoading(false) })
    return () => { active = false }
  }, [product.id])

  const purchasableProduct = { ...product, stock }
  const max = actions.available(purchasableProduct)
  const selectedQuantity = Math.min(quantity, Math.max(1, max))
  const availability = stockLoading ? 'Checking stock…' : stock === undefined ? 'Stock unavailable'
    : stock === 0 ? 'Sold out' : stock <= 3 ? `Only ${stock} left` : 'In stock'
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
          <Button disabled={max <= 0} onClick={() => actions.onAdd(purchasableProduct, selectedQuantity)} className="flex-1"><ShoppingBag size={17} />{max > 0 ? 'Add to bag' : stock === undefined || stock === 0 ? availability : 'Stock limit reached'}</Button>
        </div>
      </section>
    </div>
    {related.length > 0 && <section className="store-section" aria-labelledby="related-heading"><div className="section-heading"><h2 id="related-heading">You may also like</h2></div><ProductGrid {...actions} products={related} categories={categories} /></section>}
  </Container>
}

export function ProductDetailPage(props: ProductDetailPageProps) {
  const { id } = useParams()
  const validId = id && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
  return validId ? <ProductById key={id} id={id} {...props} /> : <NotFoundPage product />
}

function ProductById({ id, ...props }: ProductDetailPageProps & { id: string }) {
  const [result, setResult] = useState<Product | 'missing' | 'error'>()
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    catalogApi.getProductById(id).then(
      product => { if (active) setResult(product.status === 'PUBLISHED' ? product : 'missing') },
      error => { if (active) setResult(error instanceof ApiError && error.status === 404 ? 'missing' : 'error') },
    )
    return () => { active = false }
  }, [id, revision])

  if (!result) return <Container className="page-space"><p role="status">Loading product…</p></Container>
  if (result === 'missing') return <NotFoundPage product />
  if (result === 'error') return <Container className="page-space"><p role="alert">Could not load this product.</p><Button className="mt-3" variant="secondary" onClick={() => { setResult(undefined); setRevision(value => value + 1) }}>Retry</Button></Container>
  return <ProductDetail product={result} {...props} />
}
