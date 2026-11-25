import { useState } from 'react'
import { LayoutDashboard, Package, ReceiptText } from 'lucide-react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { OrderDetails } from '../components/account/OrderDetails'
import { InventoryTable } from '../components/admin/InventoryTable'
import { OrderManagementTable } from '../components/admin/OrderManagementTable'
import { StatsOverview } from '../components/admin/StatsOverview'
import { Container } from '../components/layout/Container'
import { Badge } from '../components/ui/Badge'
import { categories } from '../mocks/categories'
import type { OrderStatus, PortalOrder } from '../types/portal'
import type { Product } from '../types/product'
import { NotFoundPage } from './NotFoundPage'

const tabs = [
  { id: '', label: 'Overview', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'orders', label: 'Orders', icon: ReceiptText },
]

interface AdminPageProps {
  products: Product[]
  orders: PortalOrder[]
  onUpdateStock: (id: string, stock: number) => void
  onUpdateOrderStatus: (reference: string, status: OrderStatus) => void
}

export function AdminPage({ products, orders, onUpdateStock, onUpdateOrderStatus }: AdminPageProps) {
  const { section = '' } = useParams()
  const [reference, setReference] = useState<string>()
  const tab = tabs.find(entry => entry.id === section)
  if (!tab) return <NotFoundPage />

  return <Container className="page-space portal-page">
    <header className="portal-header">
      <div className="portal-row"><Badge>Admin</Badge><Link to="/" className="text-link font-bold">Back to Storefront</Link></div>
      <h1>Admin dashboard</h1>
    </header>
    <nav className="portal-tabs mb-6" aria-label="Admin dashboard">
      {tabs.map(({ id, label, icon: Icon }) => <NavLink end to={id ? `/admin/${id}` : '/admin'} key={id}><Icon size={17} aria-hidden="true" />{label}</NavLink>)}
    </nav>
    <section className="portal-content" aria-labelledby="admin-tab-title">
      <h2 id="admin-tab-title" className="mb-4">{tab.label}</h2>
      {!section && <StatsOverview products={products} orders={orders} />}
      {section === 'inventory' && <InventoryTable categories={categories} products={products} onUpdateStock={onUpdateStock} />}
      {section === 'orders' && <>
        <OrderManagementTable orders={orders} onUpdateOrderStatus={onUpdateOrderStatus} onView={setReference} />
        <OrderDetails drawer order={orders.find(order => order.reference === reference)} onClose={() => setReference(undefined)} />
      </>}
    </section>
  </Container>
}
