import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom'
import { adminProductManagementEnabled, adminProductsApi, type CreateProductRequest, type ProductSort, type ProductWrite } from '../api/adminProducts'
import { adminPaymentsEnabled } from '../api/adminReporting'
import { ApiError } from '../api/client'
import { inventoryAdjustmentsEnabled, inventoryApi, type InventoryResponse } from '../api/inventory'
import { AdjustInventory } from '../components/admin/AdjustInventory'
import { InitializeInventory } from '../components/admin/InitializeInventory'
import { ProductForm } from '../components/admin/ProductForm'
import { ProductImage } from '../components/catalog/ProductImage'
import { Container } from '../components/layout/Container'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { useAuth } from '../hooks/useAuth'
import { categories } from '../data/categories'
import type { Product, ProductStatus } from '../types/product'
import type { SpringPage } from '../api/catalog'
import { formatCurrency } from '../utils/formatCurrency'

type LoadStatus = 'loading' | 'ready' | 'error'
interface AdminContext {
  products: Product[]
  status: LoadStatus
  refresh: () => void
  remember: (product: Product) => void
  catalogRevision: number
  stockRefresh: () => void
  adjustmentRequests: Set<string>
}

export function AdminPage({ published, status, refresh }: { published: Product[]; status: LoadStatus; refresh: () => void }) {
  const [created, setCreated] = useState<Product[]>([])
  const [catalogRevision, setCatalogRevision] = useState(0)
  const adjustmentRequests = useRef(new Set<string>())
  const loaded = new Set(published.map(product => product.id))
  const context: AdminContext = {
    products: [...created.filter(product => !loaded.has(product.id)), ...published],
    status, catalogRevision, stockRefresh: refresh, adjustmentRequests: adjustmentRequests.current, refresh: () => { setCatalogRevision(value => value + 1); refresh() },
    remember: product => setCreated(current => [product, ...current.filter(entry => entry.id !== product.id)]),
  }
  return <Container className="page-space portal-page">
    <header className="portal-header">
      <div className="portal-row"><Badge>Admin</Badge><Link to="/" className="text-link font-bold">Back to storefront</Link></div>
      <h1>Administration</h1>
      <Link to="/admin/products/new" className="button button-primary">Add Product</Link>
    </header>
    <nav className="portal-tabs mb-6" aria-label="Administration">
      <NavLink end to="/admin">Overview</NavLink>
      <NavLink to="/admin/products">Products</NavLink>
      <NavLink to="/admin/inventory">Inventory</NavLink>
      <NavLink to="/admin/orders">Orders</NavLink>
      {adminPaymentsEnabled && <NavLink to="/admin/payments">Payments</NavLink>}
    </nav>
    <section className="portal-content"><Outlet context={context} /></section>
  </Container>
}

export function AddProductPage() {
  const { remember, refresh } = useOutletContext<AdminContext>()
  const [product, setProduct] = useState<Product>()
  const [initialStock, setInitialStock] = useState<number>()
  const [inventory, setInventory] = useState<'skipped' | 'pending' | 'initialized' | 'exists' | 'unconfirmed'>('skipped')
  const [error, setError] = useState('')
  const [published, setPublished] = useState(false)
  const [createUnconfirmed, setCreateUnconfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)

  async function create(request: CreateProductRequest, quantity?: number) {
    if (pending.current || product || createUnconfirmed) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const created = await adminProductsApi.create(request)
      remember(created)
      setProduct(created)
      setInitialStock(quantity)
      if (quantity !== undefined) {
        setInventory('pending')
        try {
          await inventoryApi.initialize(created.id, quantity)
          setInventory('initialized')
        } catch {
          setInventory('unconfirmed')
        }
      }
      refresh()
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) setError('This SKU already exists. Enter a unique SKU.')
      else if (failure instanceof ApiError && [400, 401, 403, 422].includes(failure.status)) setError(failure.message)
      else {
        setCreateUnconfirmed(true)
        setError('Creation could not be confirmed. Verify whether this SKU exists before submitting again.')
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function publish() {
    if (!adminProductManagementEnabled || pending.current || product?.status !== 'DRAFT' || inventory === 'unconfirmed') return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const updated = await adminProductsApi.updateStatus(product.id, 'PUBLISHED')
      remember(updated)
      setProduct(updated)
      setPublished(updated.status === 'PUBLISHED')
      refresh()
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409
        ? 'Publishing conflicts with the current product status. Check Product management before trying again.'
        : 'Could not confirm publication. Check Product management or retry publishing this draft.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return <div className="portal-fields">
    <nav aria-label="Breadcrumb"><Link to="/admin/products" className="text-link">Products</Link> / <span aria-current="page">Add Product</span></nav>
    <h2>Add Product</h2>
    {error && <p role="alert" className="form-feedback">{error}</p>}
    {!product && <ProductForm busy={busy} disabled={createUnconfirmed} onSave={create} />}
    {createUnconfirmed && <Button variant="secondary" className="justify-self-start" onClick={() => { setError(''); setCreateUnconfirmed(false) }}>I verified the SKU is available</Button>}
    {product && <div className="portal-panel portal-tile portal-fields">
      <p role="status">Created {product.name} · {product.sku} · <Badge>{product.status}</Badge></p>
      <p className="text-muted">Product ID {product.id}</p>
      {published && <p role="status">Product published.</p>}
      {product.status === 'DRAFT' && <div>
        <Button disabled={busy || !adminProductManagementEnabled || inventory === 'unconfirmed'} onClick={() => void publish()}>Publish product</Button>
        {!adminProductManagementEnabled && <p className="text-muted mt-2">Publishing is disabled pending live API verification.</p>}
        {inventory === 'unconfirmed' && <p className="text-muted mt-2">Confirm inventory initialization before publishing.</p>}
      </div>}
      {inventory === 'pending' && <p role="status">Initializing inventory…</p>}
      {inventory === 'initialized' && <p role="status">Inventory initialized.</p>}
      {inventory === 'exists' && <p role="status">An inventory record already exists. Its quantities were preserved.</p>}
      {inventory === 'unconfirmed' && <><p role="alert">Product created. Inventory initialization could not be confirmed.</p>
        <InitializeInventory productId={product.id} initialQuantity={initialStock} onDone={result => { setInventory(result); refresh() }} /></>}
      <div className="flex flex-wrap gap-4">
        <Link to="/admin/products" className="text-link">Product management</Link>
        <Link to="/admin/inventory" className="text-link">Inventory</Link>
        {!busy && <button type="button" className="text-link" onClick={() => { setProduct(undefined); setPublished(false); setInventory('skipped'); setError('') }}>Add another product</button>}
      </div>
    </div>}
  </div>
}

const pageSize = 20

function ProductBrowser({ inventory = false }: { inventory?: boolean }) {
  const { products, status, refresh, catalogRevision } = useOutletContext<AdminContext>()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [visibility, setVisibility] = useState<ProductStatus | ''>('')
  const [sort, setSort] = useState<ProductSort | ''>('')
  const [page, setPage] = useState(0)
  const [remote, setRemote] = useState<SpringPage<Product>>()
  const [remoteError, setRemoteError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!adminProductManagementEnabled) return
    const controller = new AbortController()
    setRemote(undefined)
    setRemoteError('')
    const delay = window.setTimeout(() => {
      adminProductsApi.list({ query, category, status: visibility || undefined, sort: sort || undefined, page, size: pageSize }, controller.signal)
        .then(result => {
          if (controller.signal.aborted) return
          if (page >= result.totalPages && page > 0) setPage(Math.max(0, result.totalPages - 1))
          else setRemote(result)
        })
        .catch(error => {
          if (!controller.signal.aborted) setRemoteError(error instanceof Error ? error.message : 'Could not load products.')
        })
    }, 200)
    return () => { window.clearTimeout(delay); controller.abort() }
  }, [query, category, visibility, sort, page, catalogRevision, retry])

  const search = query.trim().toLowerCase()
  const filtered = products.filter(product => (!category || product.categoryId === category) &&
    (!visibility || product.status === visibility) && `${product.name} ${product.description} ${product.sku}`.toLowerCase().includes(search))
      if (sort) filtered.sort((a, b) => {
    const comparison = sort.startsWith('price') ? a.price - b.price : a.name.localeCompare(b.name)
    return sort.endsWith('desc') ? -comparison : comparison
  })
  const pageCount = adminProductManagementEnabled ? remote?.totalPages ?? 0 : Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = adminProductManagementEnabled ? page : Math.min(page, pageCount - 1)
  const visible = adminProductManagementEnabled ? remote?.content ?? [] : filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  const listStatus = adminProductManagementEnabled ? remoteError ? 'error' : remote ? 'ready' : 'loading' : status
  const knownStock = new Map(products.map(product => [product.id, product.stock]))

  return <div className="portal-fields">
    <h2>{inventory ? 'Inventory' : 'Products'}</h2>
    {!adminProductManagementEnabled && <p className="text-muted">Showing the published catalog and products created during this admin visit. The full catalog is disabled pending live API verification.</p>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Input id="admin-product-search" label="Search name, description or SKU" type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(0) }} />
      <Input id="admin-category-filter" label="Category ID" value={category} onChange={event => { setCategory(event.target.value); setPage(0) }} />
      <label className="text-sm font-bold">Status<Select className="mt-1" value={visibility} onChange={event => { setVisibility(event.target.value as ProductStatus | ''); setPage(0) }}>
        <option value="">All statuses</option><option value="PUBLISHED">Published</option><option value="DRAFT">Draft</option><option value="ARCHIVED">Archived</option>
      </Select></label>
      <label className="text-sm font-bold">Sort by<Select className="mt-1" value={sort} onChange={event => { setSort(event.target.value as ProductSort | ''); setPage(0) }}>
        <option value="">Default order</option><option value="name-asc">Name, A to Z</option><option value="name-desc">Name, Z to A</option><option value="price-asc">Price, low to high</option><option value="price-desc">Price, high to low</option>
      </Select></label>
    </div>
    {listStatus === 'loading' && <p role="status">Loading products…</p>}
    {listStatus === 'error' && <div><p role="alert">{remoteError || 'Could not load the published catalog.'}</p><Button variant="secondary" onClick={() => adminProductManagementEnabled ? setRetry(value => value + 1) : refresh()}>Retry</Button></div>}
    {listStatus === 'ready' && visible.length === 0 && <p>No matching products.</p>}
    <ul className="grid gap-3 md:grid-cols-2">
      {visible.map(product => <li key={product.id} className="portal-panel p-4 portal-fields">
        <div className="flex min-w-0 items-start gap-3">
          <div className="portal-thumb"><ProductImage src={product.imageUrl} alt="" /></div>
          <div className="min-w-0">
            <h3 className="font-bold">{product.name}</h3><p className="text-muted text-sm">{product.sku} · {categories.find(entry => entry.id === product.categoryId)?.name ?? (product.categoryId || 'No category')}</p>
            <p>{formatCurrency(product.price, product.currency)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2"><Badge>{product.status}</Badge>{product.featured && <Badge>Featured</Badge>}</div>
        {inventory ? <InventoryRecord productId={product.id} refresh={refresh} /> : <>
          <p>{knownStock.get(product.id) === undefined ? 'Stock unknown' : `${knownStock.get(product.id)} available`}</p>
          <Link to={`/admin/products/${product.id}/edit`} className="text-link">Product details</Link>
        </>}
      </li>)}
    </ul>
    {pageCount > 1 && <nav className="flex flex-wrap items-center gap-3" aria-label="Product pages">
      <Button variant="secondary" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</Button>
      <span>Page {currentPage + 1} of {pageCount}</span>
      <Button variant="secondary" disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)}>Next</Button>
    </nav>}
  </div>
}

function InventoryRecord({ productId, refresh }: { productId: string; refresh: () => void }) {
  const { user } = useAuth()
  const { adjustmentRequests, stockRefresh } = useOutletContext<AdminContext>()
  const [record, setRecord] = useState<InventoryResponse | null>()
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  const [notice, setNotice] = useState('')
  function reload() {
    setRecord(undefined)
    setError(false)
    setRevision(value => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()
    inventoryApi.getRecord(productId, controller.signal).then(result => {
      if (!controller.signal.aborted) setRecord(result)
    }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [productId, revision])

  return <>
    {notice && <p role="status">{notice}</p>}
    {error ? <div><p role="alert">Inventory unknown.</p><Button variant="secondary" onClick={reload}>Retry</Button></div>
      : record === undefined ? <p role="status">Loading inventory…</p>
      : record === null ? <><p>Inventory uninitialized</p>
        <InitializeInventory productId={productId} onDone={result => {
          setNotice(result === 'exists' ? 'An inventory record already exists.' : 'Inventory initialized.')
          reload()
          refresh()
        }} /></>
      : <>
        <dl className="flex flex-wrap gap-4">
          <div><dt>Available</dt><dd className="font-bold">{record.availableQuantity}</dd></div>
          <div><dt>Reserved</dt><dd className="font-bold">{record.reservedQuantity}</dd></div>
          <div><dt>Physical units</dt><dd className="font-bold">{record.availableQuantity + record.reservedQuantity}</dd></div>
        </dl>
        {record.availableQuantity <= 3 && <span><Badge>{record.availableQuantity === 0 ? 'Sold out' : 'Low stock'}</Badge></span>}
        {inventoryAdjustmentsEnabled && user?.role === 'ADMIN' ? <>
          <AdjustInventory productId={productId} adminId={user.id} inFlight={adjustmentRequests} onApplied={() => {
            setNotice('Adjustment confirmed. Refreshing current stock.')
            reload()
            stockRefresh()
          }} />
          <Button className="justify-self-start" variant="secondary" onClick={reload}>Refresh inventory</Button>
        </> : <p className="text-muted">Stock adjustments are disabled pending live API verification.</p>}
      </>}
  </>
}

export function AdminProductsPage() { return <ProductBrowser /> }
export function AdminInventoryPage() { return <ProductBrowser inventory /> }

export function AdminEditProductPage() {
  const { id } = useParams()
  return id ? <AdminProductEditor key={id} id={id} /> : <p role="alert">Product ID is missing.</p>
}

function AdminProductEditor({ id }: { id: string }) {
  const { products, status, remember, refresh } = useOutletContext<AdminContext>()
  const [detail, setDetail] = useState<Product>()
  const [loading, setLoading] = useState(adminProductManagementEnabled)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)
  const [formRevision, setFormRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const product = adminProductManagementEnabled ? detail : products.find(entry => entry.id === id)

  useEffect(() => {
    if (!adminProductManagementEnabled) return
    const controller = new AbortController()
    setLoading(true)
    setError('')
    adminProductsApi.detail(id, controller.signal).then(result => {
      if (!controller.signal.aborted) setDetail(result)
    }).catch(error => {
      if (controller.signal.aborted) return
      setError(error instanceof ApiError && error.status === 404 ? 'Product was not found.' : 'Could not load product details.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [id, revision])

  async function change(write: () => Promise<Product>, statusChange: boolean) {
    if (!adminProductManagementEnabled || pending.current || loading || !product) return
    pending.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const updated = await write()
      setDetail(updated)
      if (!statusChange) setFormRevision(value => value + 1)
      remember(updated)
      refresh()
      setNotice(statusChange ? 'Product status is now ' + updated.status.toLowerCase() + '.' : 'Product information saved.')
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) {
        setError(statusChange ? 'Status conflict. Reload the product before trying again.' : 'This SKU is already in use.')
      } else setError(failure instanceof ApiError ? failure.message : 'Could not confirm the update. Reload the product to check its current values.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function setProductStatus(next: ProductStatus) {
    if (next === 'ARCHIVED' && !window.confirm('Archive this product? It will be removed from the storefront.')) return
    void change(() => adminProductsApi.updateStatus(id, next), true)
  }

  function reload() {
    setDetail(undefined)
    setNotice('')
    setRevision(value => value + 1)
  }

  return <div className="portal-fields">
    <nav aria-label="Breadcrumb"><Link to="/admin/products" className="text-link">Products</Link> / <span aria-current="page">Product details</span></nav>
    <h2>{product?.name ?? 'Product details'}</h2>
    {!adminProductManagementEnabled && <p>Editing and lifecycle actions are disabled pending live API verification.</p>}
    {(loading || (!adminProductManagementEnabled && status === 'loading')) && <p role="status">Loading product details…</p>}
    {error && <div><p role="alert" className="form-feedback">{error}</p>
      <Button variant="secondary" onClick={reload}>Reload product</Button>
    </div>}
    {notice && <p role="status">{notice}</p>}
    {product && <>
      <div className="flex flex-wrap items-center gap-3">
        <Badge>{product.status}</Badge>
        <Button variant="secondary" disabled={!adminProductManagementEnabled || busy || loading}
          onClick={() => setProductStatus(product.status === 'DRAFT' ? 'PUBLISHED' : 'DRAFT')}>
          {product.status === 'PUBLISHED' ? 'Unpublish' : product.status === 'ARCHIVED' ? 'Restore draft' : 'Publish'}
        </Button>
        {product.status !== 'ARCHIVED' && <Button variant="secondary" disabled={!adminProductManagementEnabled || busy || loading}
          onClick={() => setProductStatus('ARCHIVED')}>Archive</Button>}
      </div>
      <ProductForm key={formRevision} product={product} busy={busy}
        disabled={!adminProductManagementEnabled || loading}
        onSave={(request: ProductWrite) => void change(() => adminProductsApi.update(id, request), false)} />
    </>}
  </div>
}
export { AdminOrdersPage } from './AdminOrdersPage'
