import { useState } from 'react'
import { Minus, Plus, SearchX } from 'lucide-react'
import type { Category, Product } from '../../types/product'
import { formatCurrency } from '../../utils/formatCurrency'
import { ProductImage } from '../catalog/ProductImage'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'

interface InventoryRowProps {
  product: Product
  category?: Category
  onUpdateStock: (id: string, stock: number) => void
}

function InventoryRow({ product, category, onUpdateStock }: InventoryRowProps) {
  const saved = product.stock ?? 0
  const [draft, setDraft] = useState(String(saved))
  const stock = Number(draft)
  const valid = draft !== '' && Number.isSafeInteger(stock) && stock >= 0
  const statusStock = valid ? stock : saved
  const status = statusStock === 0 ? 'Sold out' : statusStock <= 3 ? 'Low stock' : 'In stock'

  return <tr>
    <th scope="row">
      <div className="inventory-product">
        <div className="portal-thumb"><ProductImage src={product.imageUrl} alt="" /></div>
        <div><p>{product.name}</p><p className="text-muted text-sm font-medium">{product.sku}</p></div>
      </div>
    </th>
    <td>{category && <Badge>{category.name}</Badge>}</td>
    <td>{formatCurrency(product.price, product.currency)}</td>
    <td>
      <div className="stock-control">
        <Button variant="icon" aria-label={`Decrease stock for ${product.name}`} disabled={!valid || stock === 0}
          onClick={() => setDraft(String(stock - 1))}><Minus size={16} /></Button>
        <input className="field" aria-label={`Stock for ${product.name}`} type="number" min="0" max={Number.MAX_SAFE_INTEGER} step="1"
          aria-invalid={!valid || undefined} value={draft} onChange={event => setDraft(event.target.value)} />
        <Button variant="icon" aria-label={`Increase stock for ${product.name}`} disabled={!valid || stock === Number.MAX_SAFE_INTEGER}
          onClick={() => setDraft(String(stock + 1))}><Plus size={16} /></Button>
      </div>
      {!valid && <p className="text-danger mt-1 text-sm">Enter a nonnegative whole number.</p>}
    </td>
    <td><Badge className={`status-badge status-${statusStock === 0 ? 'cancelled' : statusStock <= 3 ? 'pending' : 'paid'}`}>{status}</Badge></td>
    <td><Button variant="secondary" disabled={!valid || stock === saved}
      aria-label={`Save stock for ${product.name}`} onClick={() => onUpdateStock(product.id, stock)}>Save stock</Button></td>
  </tr>
}

interface InventoryTableProps {
  products: Product[]
  categories: Category[]
  onUpdateStock: InventoryRowProps['onUpdateStock']
}

export function InventoryTable({ products, categories, onUpdateStock }: InventoryTableProps) {
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const search = query.trim().toLowerCase()
  const results = products.filter(product => (!categoryId || product.categoryId === categoryId) &&
    (product.name.toLowerCase().includes(search) || product.sku.toLowerCase().includes(search)))

  return <div className="portal-fields">
    <div className="portal-form-grid">
      <Input id="inventory-search" label="Search inventory" type="search" placeholder="Product name or SKU" value={query} onChange={event => setQuery(event.target.value)} />
      <div><label className="mb-1.5 block text-sm font-bold" htmlFor="inventory-category">Category</label>
        <Select id="inventory-category" value={categoryId} onChange={event => setCategoryId(event.target.value)}>
          <option value="">All categories</option>
          {categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}
        </Select>
      </div>
    </div>
    {results.length ? <div className="portal-table-wrap" role="region" aria-label="Inventory table" tabIndex={0}>
      <table className="portal-table">
        <caption className="sr-only">Product inventory</caption>
        <thead><tr>{['Product', 'Category', 'Unit price', 'Stock', 'Status', 'Action'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{results.map(product => <InventoryRow key={product.id} product={product}
          category={categories.find(category => category.id === product.categoryId)} onUpdateStock={onUpdateStock} />)}</tbody>
      </table>
    </div> : <EmptyState icon={<SearchX size={28} />} title="No matching products" description="Try a different name, SKU, or category."
      action={<Button onClick={() => { setQuery(''); setCategoryId('') }}>Clear filters</Button>} />}
  </div>
}
