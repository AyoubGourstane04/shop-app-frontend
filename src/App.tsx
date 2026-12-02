import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { CartDrawer } from './components/cart/CartDrawer'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { AuthProvider } from './contexts/AuthContext'
import { useAuth } from './hooks/useAuth'
import { AccountPage, AccountOrders, AccountProfile, AccountAddresses } from './pages/AccountPage'
import { AdminPage, AddProductPage, AdminProductsPage, AdminEditProductPage, AdminInventoryPage, AdminOrdersPage } from './pages/AdminPage'
import { AdminDashboard, AdminPaymentsPage } from './pages/AdminReportingPages'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { UnauthorizedPage } from './pages/UnauthorizedPage'
import { CartProvider } from './contexts/CartContext'
import { useCart } from './hooks/useCart'
import { usePageNavigation } from './hooks/usePageNavigation'
import { useTheme } from './hooks/useTheme'
import { CatalogPage } from './pages/CatalogPage'
import { CheckoutPage, type CheckoutAttempt } from './pages/CheckoutPage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OrderConfirmationPage, type ConfirmedOrder } from './pages/OrderConfirmationPage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import type { Product } from './types/product'
import { catalogApi } from './api/catalog'
import { inventoryApi } from './api/inventory'

interface ProtectedRouteProps { admin?: boolean }

function SessionFeedback() {
  const { status, retry, logout } = useAuth()
  return <div className="page-space text-center">
    {status === 'loading' ? <p role="status">Checking your session…</p>
      : <><p role="alert">Could not verify your session.</p><div className="mt-3 flex flex-wrap justify-center gap-2"><button className="button button-secondary" onClick={retry}>Retry</button><button className="button button-secondary" onClick={logout}>Sign out</button></div></>}
  </div>
}

function ProtectedRoute({ admin }: ProtectedRouteProps) {
  const { role, status } = useAuth()
  const { pathname } = useLocation()
  if (status !== 'ready') return <SessionFeedback />
  if (role === 'GUEST') return <Navigate to="/login" state={{ from: pathname }} replace />
  if (admin && role !== 'ADMIN') return <UnauthorizedPage />
  return <Outlet />
}

function Storefront() {
  const { theme, setTheme } = useTheme()
  const cart = useCart()
  const auth = useAuth()
  const [products, setProducts] = useState<Product[]>([])
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [catalogRetry, setCatalogRetry] = useState(0)
  const published = products.filter(product => product.status === 'PUBLISHED')
  const [drawer, setDrawer] = useState<'open' | 'closed' | 'navigated'>('closed')
  const identity = auth.user?.id ?? 'guest'
  const activeCheckout = useRef<CheckoutAttempt | null>(null)
  const [confirmation, setConfirmation] = useState<{ identity: string; value: ConfirmedOrder } | null>(null)
  useEffect(() => { setConfirmation(null) }, [identity])
  const refreshStock = useCallback(() => {
    setCatalogRetry(value => value + 1)
  }, [])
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
    let active = true

    async function loadCatalog() {
      try {
        const products = await catalogApi.getAllProducts()
        const stock = await inventoryApi.getBatchStock(products.map(product => product.id)).catch(() => ({} as Record<string, number>))
        if (!active) return
        setProducts(products.map(product => ({ ...product, stock: stock[product.id] })))
        setCatalogStatus('ready')
      } catch {
        if (active) setCatalogStatus('error')
      }
    }

    void loadCatalog()
    return () => { active = false }
  }, [catalogRetry])

  function announce(message: string) {
    setAnnouncement(current => ({ message, revision: current.revision + 1 }))
  }

  function add(product: Product, quantity = 1) {
    const amount = Math.min(quantity, cart.available(product))
    if (amount < 1) return
    cart.add(product, amount)
    announce(`Added ${amount} × ${product.name} to your bag.`)
  }

  const catalogFeedback = catalogStatus === 'loading'
    ? <p role="status" className="page-space text-center">Loading products…</p>
    : catalogStatus === 'error'
      ? <div className="page-space text-center">
          <p role="alert">Could not load products.</p>
          <button type="button" className="button button-secondary mt-3" onClick={() => {
            setCatalogStatus('loading')
            setCatalogRetry(retry => retry + 1)
          }}>Retry</button>
        </div>
      : null

  const actions = { onAdd: add, available: cart.available, products: published }

  return <div className="app-shell">
    <a className="skip-link button button-primary" href="#main-content">Skip to content</a>
    <Navbar user={auth.user} role={auth.role} onLogout={() => { activeCheckout.current = null; auth.logout() }} theme={theme} onThemeChange={setTheme} itemCount={cart.summary.itemCount} cartDisabled={processing} onOpenCart={() => setDrawer('open')} />
    <main id="main-content" tabIndex={-1} className="flex-1">
      <Routes>
        <Route path="/" element={catalogFeedback ?? <HomePage {...actions} />} />
        <Route path="/products" element={catalogFeedback ?? <CatalogPage {...actions} />} />
        <Route path="/products/:id" element={<ProductDetailPage {...actions} />} />
        <Route path="/checkout" element={auth.status !== 'ready' ? <SessionFeedback /> :
          !auth.user && activeCheckout.current && activeCheckout.current.identity !== 'guest'
            ? <Navigate to="/login" state={{ from: '/checkout' }} replace />
            : <CheckoutPage key={identity} user={auth.user} activeCheckout={activeCheckout} onComplete={value => setConfirmation({ identity, value })} onProcessingChange={setProcessing} onStockChanged={() => {
          refreshStock()
          cart.refreshStock()
        }} />} />
        <Route path="/order-confirmation" element={<OrderConfirmationPage confirmation={auth.status === 'ready' && confirmation?.identity === identity ? confirmation.value : null} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<AccountPage key={identity} />}>
            <Route index element={<Navigate replace to="orders" />} />
            <Route path="orders" element={<AccountOrders />} />
            <Route path="orders/:id" element={<AccountOrders />} />
            <Route path="profile" element={<AccountProfile />} />
            <Route path="addresses" element={<AccountAddresses />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute admin />}>
          <Route path="/admin" element={<AdminPage key={identity} published={published} status={catalogStatus} refresh={() => {
            refreshStock()
            cart.refreshStock()
          }} />}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/new" element={<AddProductPage />} />
            <Route path="products/:id/edit" element={<AdminEditProductPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:id" element={<AdminOrdersPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="payments/:id" element={<AdminPaymentsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </main>
    <Footer />
    <CartDrawer open={drawer === 'open'} navigated={drawer === 'navigated'} items={cart.items} summary={cart.summary} stockCheckError={cart.stockCheckError}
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
