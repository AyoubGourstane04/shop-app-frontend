import { SlidersHorizontal } from 'lucide-react'
import type { Category } from '../../types/product'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'

export interface CatalogFilters {
  query: string
  category: string
  min: string
  max: string
  sort: string
}

interface ProductFiltersProps {
  filters: CatalogFilters
  categories: Category[]
  onChange: (key: keyof CatalogFilters, value: string) => void
  focusSearch: boolean
}

export function ProductFilters({ filters, categories, onChange, focusSearch }: ProductFiltersProps) {
  return <div className="filter-bar">
    <Input id="catalog-search" name="query" label="Search products" type="search" placeholder="e.g. Field Jacket" autoFocus={focusSearch} value={filters.query} onChange={event => onChange('query', event.target.value)} />
    <div>
      <label htmlFor="catalog-sort" className="mb-1.5 block text-sm font-bold">Sort by</label>
      <Select id="catalog-sort" value={filters.sort} onChange={event => onChange('sort', event.target.value)}>
        <option value="">Featured</option><option value="price-asc">Price · low to high</option><option value="price-desc">Price · high to low</option>
        <option value="name-asc">Name · A to Z</option><option value="name-desc">Name · Z to A</option>
      </Select>
    </div>
    <details className="filter-panel">
      <summary><SlidersHorizontal size={17} /> Filters</summary>
      <div className="filter-fields">
        <div><label htmlFor="catalog-category" className="mb-1.5 block text-sm font-bold">Category</label>
          <Select id="catalog-category" value={filters.category} onChange={event => onChange('category', event.target.value)}>
            <option value="">All categories</option>{categories.map(category => <option key={category.id} value={category.slug}>{category.name}</option>)}
          </Select>
        </div>
        <Input id="catalog-min" label="Min price ($)" type="number" min="0" step="0.01" placeholder="0" value={filters.min} onChange={event => onChange('min', event.target.value)} />
        <Input id="catalog-max" label="Max price ($)" type="number" min="0" step="0.01" placeholder="Any" value={filters.max} onChange={event => onChange('max', event.target.value)} />
      </div>
    </details>
  </div>
}
