import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { adminOrdersApi, adminOrdersEnabled } from '../api/adminOrders'
import type { OrderStatus } from '../api/orders'
import { ManagedOrder } from '../components/account/ManagedOrder'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { formatCurrency } from '../utils/formatCurrency'

const statuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PAID', 'CANCELLED']

export function AdminOrdersPage() {
  const { id } = useParams()
  if (!adminOrdersEnabled) return <><h2>Orders</h2><p>Admin order access is disabled pending live API verification.</p></>
  return id ? <AdminOrder key={id} id={id} /> : <AdminOrderList />
}

function AdminOrder({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => adminOrdersApi.detail(id, signal), [id])
  return <><Link to="/admin/orders" className="text-link">Back to orders</Link><ManagedOrder load={load} /></>
}

function AdminOrderList() {
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [result, setResult] = useState<Awaited<ReturnType<typeof adminOrdersApi.list>>>()
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setResult(undefined)
    setError(false)
    const timer = window.setTimeout(() => {
      adminOrdersApi.list(page, query, status || undefined, controller.signal).then(data => {
        if (controller.signal.aborted) return
        if (page > 0 && page >= data.totalPages) setPage(Math.max(0, data.totalPages - 1))
        else setResult(data)
      }).catch(() => { if (!controller.signal.aborted) setError(true) })
    }, 200)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [page, query, status, revision])

  return <div className="portal-fields">
    <h2>Orders</h2>
    <div className="grid gap-3 sm:grid-cols-2">
      <Input id="admin-order-search" label="Order reference, order ID or customer ID" type="search"
        value={query} onChange={event => { setQuery(event.target.value); setPage(0) }} />
      <label className="text-sm font-bold">Status<Select value={status} onChange={event => {
        setStatus(event.target.value as OrderStatus | ''); setPage(0)
      }}><option value="">All statuses</option>{statuses.map(value => <option key={value}>{value}</option>)}</Select></label>
    </div>
    {error ? <div><p role="alert">Could not load orders.</p><Button variant="secondary" onClick={() => setRevision(value => value + 1)}>Retry</Button></div>
      : !result ? <p role="status">Loading orders…</p>
      : result.content.length === 0 ? <p>No matching orders.</p>
      : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Order table">
        <table className="portal-table">
          <thead><tr>{['Reference', 'Date', 'Customer', 'Total', 'Status'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{result.content.map(order => <tr key={order.id}>
            <td><Link to={order.id} className="text-link">{order.orderNumber}</Link></td>
            <td>{new Date(order.createdAt).toLocaleDateString()}</td><td>{order.guest ? 'Guest' : order.customer?.name ?? 'Unavailable'}</td>
            <td>{formatCurrency(order.totalAmount, order.currency)}</td><td>{order.status}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    {result && result.totalPages > 1 && <nav className="flex flex-wrap items-center gap-3" aria-label="Order pages">
      <Button variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
      <span>Page {page + 1} of {result.totalPages}</span>
      <Button variant="secondary" disabled={page + 1 >= result.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
    </nav>}
  </div>
}
