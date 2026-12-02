import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { authorizedOrdersEnabled, customerOrderAuthorization, ordersApi, type OrderResponse } from '../api/orders'
import { ManagedOrder } from '../components/account/ManagedOrder'
import { AccountSettings } from '../components/account/AccountSettings'
import { OrderReceipt } from '../components/account/OrderDetails'
import { Container } from '../components/layout/Container'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../hooks/useAuth'
import { formatCurrency } from '../utils/formatCurrency'
import { NotFoundPage } from './NotFoundPage'

export function AccountPage() {
  const { user } = useAuth()
  if (!user) return null
  return <Container className="page-space portal-page">
    <header className="portal-header">
      <Badge>{user.role === 'ADMIN' ? 'Administrator' : 'Member'}</Badge>
      <h1>Hello, {user.firstName}</h1>
      <p className="text-muted">{user.email}</p>
    </header>
    <div className="account-layout">
      <nav className="portal-tabs account-tabs" aria-label="Your account">
        <NavLink to="orders">Order history</NavLink>
        <NavLink to="profile">Personal profile</NavLink>
        <NavLink to="addresses">Saved addresses</NavLink>
      </nav>
      <section className="portal-content"><Outlet /></section>
    </div>
  </Container>
}

export function AccountOrders() {
  const { id } = useParams()
  return id && authorizedOrdersEnabled ? <CustomerOrder key={id} id={id} /> : <OrderHistory id={id} />
}

function CustomerOrder({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => ordersApi.detail(id, customerOrderAuthorization(), signal), [id])
  return <><Link to="/account/orders" className="text-link">Back to order history</Link>
    <ManagedOrder load={load} authorization={customerOrderAuthorization} />
  </>
}

function OrderHistory({ id }: { id?: string }) {
  const [orders, setOrders] = useState<OrderResponse[]>()
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    ordersApi.getMyOrders(controller.signal).then(result => {
      if (!controller.signal.aborted) setOrders(result.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)))
    }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [revision])

  if (error) return <><p role="alert">Could not load your orders.</p><button className="button button-secondary mt-3" onClick={() => { setError(false); setRevision(value => value + 1) }}>Retry</button></>
  if (!orders) return <p role="status">Loading your orders…</p>

  if (id) {
    const order = orders.find(entry => entry.id === id)
    return order ? <>
      <Link to="/account/orders" className="text-link">Back to order history</Link>
      <OrderReceipt order={order} />
    </> : <NotFoundPage />
  }

  return <>
    <h2 className="mb-4">Order history</h2>
    {orders.length ? <ul className="portal-fields">{orders.map(order => <li className="portal-panel p-4" key={order.id}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link className="text-link font-bold" to={order.id}>{order.orderNumber}</Link>
        <Badge>{order.status}</Badge>
      </div>
      <p className="text-muted mt-2">{new Date(order.createdAt).toLocaleDateString()} · {formatCurrency(order.totalAmount, order.currency)}</p>
    </li>)}</ul> : <p>Orders placed while signed in will appear here. <Link to="/products" className="text-link">Start shopping</Link></p>}
  </>
}

export function AccountProfile() {
  const { user } = useAuth()
  return user ? <AccountSettings key={user.id} user={user} /> : null
}

export function AccountAddresses() {
  return <><h2 className="mb-4">Saved addresses</h2><p>Address storage is currently unavailable. Enter your shipping address at checkout.</p></>
}
