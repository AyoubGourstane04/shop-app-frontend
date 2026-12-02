import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { adminDashboardEnabled, adminPaymentsEnabled, adminReportingApi } from '../api/adminReporting'
import { adminOrdersEnabled } from '../api/adminOrders'
import { ApiError } from '../api/client'
import { Button } from '../components/ui/Button'
import { formatCurrency } from '../utils/formatCurrency'

function Metrics({ title, rows, link, linkText }: {
  title: string
  rows: [string, number][]
  link: string
  linkText: string
}) {
  return <section className="portal-panel portal-tile portal-fields">
    <h3 className="font-bold">{title}</h3>
    <dl className="grid gap-2">{rows.map(([label, total]) =>
      <div className="flex justify-between gap-3" key={label}><dt>{label}</dt><dd className="font-bold">{total}</dd></div>)}</dl>
    <Link to={link} className="text-link">{linkText}</Link>
  </section>
}

export function AdminDashboard() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof adminReportingApi.dashboard>>>()
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!adminDashboardEnabled) return
    const controller = new AbortController()
    adminReportingApi.dashboard(controller.signal).then(result => {
      if (!controller.signal.aborted) setStats(result)
    }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [revision])

  function refresh() {
    setStats(undefined)
    setError(false)
    setRevision(value => value + 1)
  }

  return <div className="portal-fields">
    <div className="portal-row"><h2>Overview</h2>
      {adminDashboardEnabled && <Button variant="secondary" disabled={!stats && !error} onClick={refresh}>Refresh dashboard</Button>}
    </div>
    {!adminDashboardEnabled ? <p>Dashboard statistics are disabled pending live API verification.</p>
      : error ? <p role="alert">Could not load dashboard statistics.</p>
      : !stats ? <p role="status">Loading dashboard…</p>
      : <div className="portal-form-grid">
        <Metrics title="Products" rows={[
          ['Total', stats.products.total], ['Published', stats.products.published],
          ['Draft', stats.products.draft], ['Archived', stats.products.archived],
        ]} link="/admin/products" linkText="Manage products" />
        <Metrics title="Published inventory" rows={[
          ['Low stock (1–5 available)', stats.inventory.lowStock], ['Sold out', stats.inventory.soldOut],
        ]} link="/admin/inventory" linkText="View inventory" />
        <Metrics title="Orders" rows={[
          ['Pending', stats.orders.pending], ['Confirmed', stats.orders.confirmed],
          ['Paid', stats.orders.paid], ['Cancelled', stats.orders.cancelled],
        ]} link="/admin/orders" linkText="View orders" />
        <section className="portal-panel portal-tile portal-fields">
          <h3 className="font-bold">All-time paid revenue</h3>
          {stats.paidRevenue.length ? <dl className="grid gap-2">{stats.paidRevenue.map(({ currency, amount }) =>
            <div className="flex justify-between gap-3" key={currency}><dt>{currency}</dt><dd className="font-bold">{formatCurrency(amount, currency)}</dd></div>)}</dl>
            : <p>No paid revenue recorded.</p>}
          {adminPaymentsEnabled && <Link to="/admin/payments" className="text-link">View payments</Link>}
        </section>
      </div>}
  </div>
}

export function AdminPaymentsPage() {
  const { id } = useParams()
  if (!adminPaymentsEnabled) return <><h2>Payments</h2><p>Payment monitoring is disabled pending live API verification.</p></>
  return id ? <PaymentDetail id={id} key={id} /> : <PaymentList />
}

function PaymentList() {
  const [page, setPage] = useState(0)
  const [revision, setRevision] = useState(0)
  const [data, setData] = useState<Awaited<ReturnType<typeof adminReportingApi.payments>>>()
  const [error, setError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setData(undefined)
    setError(false)
    adminReportingApi.payments(page, controller.signal).then(result => {
      if (controller.signal.aborted) return
      if (page > 0 && page >= result.totalPages) setPage(Math.max(0, result.totalPages - 1))
      else setData(result)
    }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [page, revision])

  return <div className="portal-fields">
    <h2>Payments</h2>
    {error ? <div><p role="alert">Could not load payments.</p><Button variant="secondary" onClick={() => setRevision(value => value + 1)}>Retry</Button></div>
      : !data ? <p role="status">Loading payments…</p>
      : !data.content.length ? <p>No payments recorded.</p>
      : <div className="portal-table-wrap" tabIndex={0} role="region" aria-label="Payment table">
        <table className="portal-table">
          <thead><tr>{['Payment', 'Order', 'Date', 'Amount', 'Method', 'Status'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{data.content.map(payment => <tr key={payment.id}>
            <td><Link className="text-link" to={payment.id}>{payment.id}</Link></td>
            <td>{payment.orderNumber ?? payment.orderId}</td><td>{new Date(payment.createdAt).toLocaleString()}</td>
            <td>{formatCurrency(payment.amount, payment.currency)}</td><td>{payment.method}</td><td>{payment.status}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    {data && data.totalPages > 1 && <nav className="flex flex-wrap items-center gap-3" aria-label="Payment pages">
      <Button variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
      <span>Page {page + 1} of {data.totalPages}</span>
      <Button variant="secondary" disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
    </nav>}
  </div>
}

function PaymentDetail({ id }: { id: string }) {
  const [payment, setPayment] = useState<Awaited<ReturnType<typeof adminReportingApi.payment>>>()
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    adminReportingApi.payment(id, controller.signal).then(result => {
      if (!controller.signal.aborted) setPayment(result)
    }).catch(error => {
      if (!controller.signal.aborted) setError(error instanceof ApiError && error.status === 404 ? 'Payment unavailable.' : 'Could not load payment details.')
    })
    return () => controller.abort()
  }, [id, revision])

  return <div className="portal-fields">
    <Link to="/admin/payments" className="text-link">Back to payments</Link>
    <h2>Payment details</h2>
    {error ? <div><p role="alert">{error}</p><Button variant="secondary" onClick={() => { setError(''); setRevision(value => value + 1) }}>Retry</Button></div>
      : !payment ? <p role="status">Loading payment…</p>
      : <dl className="portal-panel portal-tile portal-fields break-words">
        <div><dt className="font-bold">Payment ID</dt><dd>{payment.id}</dd></div>
        <div><dt className="font-bold">Order</dt><dd>{adminOrdersEnabled
          ? <Link to={'/admin/orders/' + payment.orderId} className="text-link">{payment.orderNumber ?? payment.orderId}</Link>
          : payment.orderNumber ?? payment.orderId}</dd></div>
        <div><dt className="font-bold">Amount</dt><dd>{formatCurrency(payment.amount, payment.currency)}</dd></div>
        <div><dt className="font-bold">Status</dt><dd>{payment.status}</dd></div>
        <div><dt className="font-bold">Method</dt><dd>{payment.method}</dd></div>
        <div><dt className="font-bold">Created</dt><dd>{new Date(payment.createdAt).toLocaleString()}</dd></div>
        <div><dt className="font-bold">External transaction ID</dt><dd>{payment.externalTransactionId ?? 'Unavailable'}</dd></div>
      </dl>}
  </div>
}
