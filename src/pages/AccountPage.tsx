import { useState } from 'react'
import { MapPin, ReceiptText, UserRound } from 'lucide-react'
import { Link, Navigate, NavLink, useParams } from 'react-router-dom'
import { AddressBook } from '../components/account/AddressBook'
import { OrderDetails } from '../components/account/OrderDetails'
import { OrderHistoryCard } from '../components/account/OrderHistoryCard'
import { ProfileForm } from '../components/account/ProfileForm'
import { Container } from '../components/layout/Container'
import { Badge } from '../components/ui/Badge'
import { EmptyState } from '../components/ui/EmptyState'
import { useAuth } from '../hooks/useAuth'
import type { PortalOrder, SavedAddress } from '../types/portal'
import { NotFoundPage } from './NotFoundPage'

const sections = [
  { id: 'orders', label: 'Order history', icon: ReceiptText },
  { id: 'profile', label: 'Personal profile', icon: UserRound },
  { id: 'addresses', label: 'Saved addresses', icon: MapPin },
]

interface AccountPageProps {
  orders: PortalOrder[]
  addresses: Record<string, SavedAddress[]>
  onSaveAddress: (userId: string, address: SavedAddress) => void
  onDeleteAddress: (userId: string, addressId: string) => void
  onNotice: (message: string) => void
}

export function AccountPage({ orders, addresses, onSaveAddress, onDeleteAddress, onNotice }: AccountPageProps) {
  const auth = useAuth()
  const { section } = useParams()
  const [reference, setReference] = useState<string>()
  const user = auth.user

  if (!user) return null
  if (!section) return <Navigate to="/account/orders" replace />
  if (!sections.some(entry => entry.id === section)) return <NotFoundPage />

  const history = orders.filter(order => order.customerId === user.id)
  return <Container className="page-space portal-page">
    <header className="portal-header">
      <Badge>{user.role === 'ADMIN' ? 'Administrator' : 'Member'}</Badge>
      <h1>Hello, {user.firstName}</h1>
      <p className="text-muted">{user.email}</p>
    </header>
    <div className="account-layout">
      <nav className="portal-tabs account-tabs" aria-label="Your account">
        {sections.map(({ id, label, icon: Icon }) => <NavLink end key={id} to={`/account/${id}`}><Icon size={17} aria-hidden="true" />{label}</NavLink>)}
      </nav>
      <div className="portal-content">
        {section === 'orders' && <>
          <h2 className="mb-4">Order history</h2>
          {history.length ? <div className="portal-fields">{history.map(order => <OrderHistoryCard key={order.reference} order={order} onView={setReference} />)}</div>
            : <EmptyState icon={<ReceiptText size={30} />} title="No orders yet" description="Orders placed from your account will appear here."
              action={<Link className="button button-primary" to="/products">Start shopping</Link>} />}
          <OrderDetails order={history.find(order => order.reference === reference)} onClose={() => setReference(undefined)} />
        </>}
        {section === 'profile' && <>
          <h2 className="mb-4">Personal profile</h2>
          <ProfileForm key={user.id} user={user} onNotice={onNotice} onUpdateProfile={auth.updateProfile} onChangePassword={auth.changePassword} />
        </>}
        {section === 'addresses' && <AddressBook key={user.id} user={user} addresses={addresses[user.id] ?? []}
          onSave={address => onSaveAddress(user.id, address)} onDelete={id => onDeleteAddress(user.id, id)} />}
      </div>
    </div>
  </Container>
}
