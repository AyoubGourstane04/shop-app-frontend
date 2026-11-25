import { CircleDollarSign, Package, PackageX, ReceiptText } from 'lucide-react'
import type { PortalOrder } from '../../types/portal'
import type { Product } from '../../types/product'
import { formatCurrency } from '../../utils/formatCurrency'

interface StatsOverviewProps { orders: PortalOrder[]; products: Product[] }

export function StatsOverview({ orders, products }: StatsOverviewProps) {
  const stats = [
    { label: 'Total orders', value: orders.length, icon: ReceiptText },
    { label: 'Active revenue', value: formatCurrency(orders.reduce((total, order) => total + (order.status === 'PAID' ? order.summary.subtotal : 0), 0)), icon: CircleDollarSign },
    { label: 'Low stock alerts', value: products.filter(({ stock }) => stock !== undefined && stock > 0 && stock <= 3).length, icon: Package },
    { label: 'Out of stock', value: products.filter(({ stock }) => stock === 0).length, icon: PackageX },
  ]

  return <dl className="stats-grid">
    {stats.map(({ label, value, icon: Icon }) => <div className="portal-panel portal-tile stat-card" key={label}>
      <Icon size={20} aria-hidden="true" /><dt className="text-muted font-bold">{label}</dt><dd>{value}</dd>
    </div>)}
  </dl>
}
