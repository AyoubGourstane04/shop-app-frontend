import { useSearchParams } from 'react-router-dom'
import { SearchX, X } from 'lucide-react'
import { ProductFilters, type CatalogFilters } from '../components/catalog/ProductFilters'
import { ProductGrid, type PurchaseActions } from '../components/catalog/ProductGrid'
import { Container } from '../components/layout/Container'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { categories } from '../data/categories'
import type { Product } from '../types/product'
import { formatCurrency } from '../utils/formatCurrency'

interface CatalogPageProps extends PurchaseActions { products: Product[] }

export function CatalogPage({ products, ...actions }: CatalogPageProps) {
  const [params, setParams] = useSearchParams()
  const filters: CatalogFilters = {
    query: params.get('query') ?? '',
    category: params.get('category') ?? '',
    min: params.get('min') ?? '',
    max: params.get('max') ?? '',
    sort: params.get('sort') ?? '',
  }
  const category = categories.find(item => item.slug === filters.category)
  const query = filters.query.trim().toLowerCase()
  const min = Math.max(0, Number(filters.min) || 0)
  const max = filters.max && Number.isFinite(Number(filters.max)) ? Math.max(0, Number(filters.max)) : Infinity
  const results = products.filter(product =>
    (!category || product.categoryId === category.id) && product.name.toLowerCase().includes(query) && product.price >= min && product.price <= max)
  switch (filters.sort) {
    case 'price-asc': results.sort((a, b) => a.price - b.price); break
    case 'price-desc': results.sort((a, b) => b.price - a.price); break
    case 'name-asc': results.sort((a, b) => a.name.localeCompare(b.name)); break
    case 'name-desc': results.sort((a, b) => b.name.localeCompare(a.name)); break
    default: results.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
  }
  const update = (key: keyof CatalogFilters, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const clear = () => setParams(filters.sort ? { sort: filters.sort } : {}, { replace: true, preventScrollReset: true })
  const active: { key: keyof CatalogFilters; label: string }[] = []
  if (query) active.push({ key: 'query', label: `Search: ${filters.query.trim()}` })
  if (category) active.push({ key: 'category', label: category.name })
  const currency = products[0]?.currency
  const singleCurrency = currency && products.every(product => product.currency === currency)
  const formatPriceFilter = (amount: number) => singleCurrency ? formatCurrency(amount, currency) : amount.toLocaleString()
  if (filters.min) active.push({ key: 'min', label: `From ${formatPriceFilter(min)}` })
  if (max !== Infinity) active.push({ key: 'max', label: `Up to ${formatPriceFilter(max)}` })

  return <Container className="page-space">
    <div className="catalog-intro"><p className="eyebrow">The collection</p><h1>Shop all</h1><p className="text-muted">Everyday staples, versatile layers, and the pieces you carry with you.</p></div>
    <ProductFilters key={params.get('search') ?? 'browse'} filters={filters} categories={categories} onChange={update} focusSearch={params.has('search')} />
    <div className="mb-6 mt-5 flex flex-wrap items-center gap-2">
      <p aria-live="polite" className="mr-2 text-sm font-bold">{results.length} {results.length === 1 ? 'product' : 'products'}</p>
      {active.map(({ key, label }) => <button type="button" key={key} className="filter-chip" aria-label={`Remove filter: ${label}`} onClick={() => update(key, '')}>{label}<X size={14} /></button>)}
      {active.length > 0 && <button type="button" className="text-link min-h-11 px-2 text-sm font-bold" onClick={clear}>Clear filters</button>}
    </div>
    {results.length ? <ProductGrid {...actions} products={results} categories={categories} /> :
      <EmptyState icon={<SearchX size={32} />} title="No products found" description={min > max ? 'Enter a maximum price at least as high as the minimum.' : 'Try a different search or clear your filters to see the full collection.'} action={<Button onClick={clear}>Clear filters</Button>} />}
  </Container>
}
