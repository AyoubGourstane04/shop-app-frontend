import { useEffect, useState } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { CartDrawer } from './components/cart/CartDrawer'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { AuthProvider } from './contexts/AuthContext'
import { useAuth } from './hooks/useAuth'
import { mockAddresses, mockOrders } from './mocks/orders'
import { products as mockProducts } from './mocks/products'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { UnauthorizedPage } from './pages/UnauthorizedPage'
import type { OrderStatus, PortalOrder, SavedAddress } from './types/portal'
import { CartProvider } from './contexts/CartContext'
import { useCart } from './hooks/useCart'
import { usePageNavigation } from './hooks/usePageNavigation'
import { useTheme } from './hooks/useTheme'
import { CatalogPage } from './pages/CatalogPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OrderConfirmationPage } from './pages/OrderConfirmationPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import type { Order } from './types/checkout'
import type { Product } from './types/product'
import { catalogApi } from './api/catalog'

interface ProtectedRouteProps { admin?: boolean }

function ProtectedRoute({ admin }: ProtectedRouteProps) {
  const { role } = useAuth()
  const { pathname } = useLocation()
  if (role === 'GUEST') return <Navigate to="/login" state={{ from: pathname }} replace />
  if (admin && role !== 'ADMIN') return <UnauthorizedPage />
  return <Outlet />
}

function Storefront() {
  const { theme, setTheme } = useTheme()
  const cart = useCart()
  const auth = useAuth()
  const [products, setProducts] = useState(mockProducts)
  const [orders, setOrders] = useState(mockOrders)
  const [addresses, setAddresses] = useState(mockAddresses)
  const published = products.filter(product => product.status === 'PUBLISHED')
  const [drawer, setDrawer] = useState<'open' | 'closed' | 'navigated'>('closed')
  const [order, setOrder] = useState<Order | null>(null)
  const [processing, setProcessing] = useState(false)
  const [announcement, setAnnouncement] = useState({ message: '', revision: 0 })
  usePageNavigation()

  useEffect(() => {
    if (!announcement.message) return
    const timer = window.setTimeout(() => {
      setAnnouncement(current => ({ ...current, message: '' }))
    }, 3500)
    return () => window.clearTimeout(timer)
  }, [announcement])

  useEffect(() => {
    catalogApi.getProducts()
      .then(liveProducts => {
        if (liveProducts.length > 0) {
          setProducts(liveProducts)
        }
      })
      .catch(err => {
        console.warn('Could not load products from backend, using fallback:', err)
      })
  }, [])

  function announce(message: string) {
    setAnnouncement(current => ({ message, revision: current.revision + 1 }))
  }

  function add(product: Product, quantity = 1) {
    const amount = Math.min(quantity, cart.available(product))
    if (amount < 1) return
    cart.add(product, amount)
    announce(`Added ${amount} × ${product.name} to your bag.`)
  }

  function updateStock(id: string, stock: number) {
    const product = products.find(item => item.id === id)
    if (!product || !Number.isSafeInteger(stock) || stock < 0) return
    const updated = { ...product, stock }
    setProducts(current => current.map(item => item.id === id ? updated : item))
    cart.reconcileStock(updated)
    announce(`Stock saved for ${product.name}.`)
  }

  function updateOrderStatus(reference: string, status: OrderStatus) {
    setOrders(current => current.map(item => item.reference === reference ? { ...item, status } : item))
    announce(`Order ${reference} updated to ${status.toLowerCase()}.`)
  }

  function completeOrder(completed: PortalOrder) {
    setOrders(current => [completed, ...current])
    setOrder(completed)
  }

  function saveAddress(userId: string, address: SavedAddress) {
    setAddresses(current => {
      const existing = current[userId] ?? []
      const next = existing.some(entry => entry.id === address.id)
        ? existing.map(entry => entry.id === address.id ? address : entry)
        : [...existing, address]
      const primary = address.primary ? address.id : (next.find(entry => entry.primary) ?? next[0]).id
      return { ...current, [userId]: next.map(entry => ({ ...entry, primary: entry.id === primary })) }
    })
    announce('Shipping address saved.')
  }

  function deleteAddress(userId: string, addressId: string) {
    setAddresses(current => {
      const next = (current[userId] ?? []).filter(entry => entry.id !== addressId)
      if (next.length && !next.some(entry => entry.primary)) next[0] = { ...next[0], primary: true }
      return { ...current, [userId]: next }
    })
    announce('Shipping address deleted.')
  }

  const actions = { onAdd: add, available: cart.available, products: published }

  return <div className="app-shell">
    <a className="skip-link button button-primary" href="#main-content">Skip to content</a>
    <Navbar user={auth.user} role={auth.role} onLogout={auth.logout} onSwitchRole={auth.switchDevRole} theme={theme} onThemeChange={setTheme} itemCount={cart.summary.itemCount} cartDisabled={processing} onOpenCart={() => setDrawer('open')} />
    <main id="main-content" tabIndex={-1} className="flex-1">
      <Routes>
        <Route path="/" element={<HomePage {...actions} />} />
        <Route path="/products" element={<CatalogPage {...actions} />} />
        <Route path="/products/:id" element={<ProductDetailPage {...actions} />} />
        <Route path="/checkout" element={<CheckoutPage key={auth.user?.id ?? 'guest'} user={auth.user} onComplete={completeOrder} onProcessingChange={setProcessing} />} />
        <Route path="/order-confirmation" element={<OrderConfirmationPage order={order} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/account/:section?" element={<AccountPage orders={orders} addresses={addresses}
            onSaveAddress={saveAddress} onDeleteAddress={deleteAddress} onNotice={announce} />} />
        </Route>
        <Route element={<ProtectedRoute admin />}>
          <Route path="/admin/:section?" element={<AdminPage orders={orders} products={products}
            onUpdateStock={updateStock} onUpdateOrderStatus={updateOrderStatus} />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
    <Footer />
    <CartDrawer open={drawer === 'open'} navigated={drawer === 'navigated'} items={cart.items} summary={cart.summary}
      onClose={() => setDrawer('closed')} onNavigate={() => setDrawer('navigated')} onQuantityChange={cart.changeQuantity}
      onRemove={id => {
        const removed = cart.items.find(item => item.product.id === id)
        cart.remove(id)
        announce(removed ? `Removed ${removed.product.name} from your bag.` : 'Bag updated.')
      }} />
    <div role="status" className={announcement.message ? 'store-toast' : 'sr-only'}>
      <span key={announcement.revision}>{announcement.message}</span>
    </div>
  </div>
}

export default function App() {
  return <AuthProvider><CartProvider><Storefront /></CartProvider></AuthProvider>
}
