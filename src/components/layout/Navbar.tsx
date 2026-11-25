import { Monitor, Moon, Search, ShoppingBag, Sun, TestTubeDiagonal } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import type { Theme } from '../../contexts/ThemeContext'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'
import { Container } from './Container'
import { UserMenu } from './UserMenu'
import type { SessionRole, UserProfile } from '../../types/user'

interface NavbarProps {
  user: UserProfile | null
  role: SessionRole
  onLogout: () => void
  onSwitchRole: (role: SessionRole) => void
  theme: Theme
  itemCount: number
  cartDisabled: boolean
  onOpenCart: () => void
  onThemeChange: (theme: Theme) => void
}

export function Navbar({ theme, itemCount, cartDisabled, onOpenCart, onThemeChange, user, role, onLogout, onSwitchRole }: NavbarProps) {
  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor
  return <header className="site-header">
    <Container className="nav-layout">
      <Link to="/" className="wordmark">Form <i>&amp;</i> Field<span>.</span></Link>
      <nav aria-label="Main navigation" className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/products">Shop all</NavLink>
        <Link to="/products?category=layers">Layers</Link>
        <Link to="/products?category=accessories">Accessories</Link>
        {role === 'ADMIN' && <NavLink className="admin-nav-link" to="/admin">Admin Dashboard</NavLink>}
      </nav>
      <div className="nav-controls">
        <Link to="/products?search=1" className="icon-button" aria-label="Search products"><Search size={20} /></Link>
        <div className="theme-control">
          <ThemeIcon size={19} aria-hidden="true" />
          <Select aria-label="Color theme" value={theme} onChange={event => {
            const value = event.target.value
            if (value === 'light' || value === 'dark' || value === 'system') onThemeChange(value)
          }}>
            <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
          </Select>
        </div>
        <div className="theme-control dev-role-control" title="Demo role">
          <TestTubeDiagonal size={18} aria-hidden="true" />
          <Select aria-label="Demo role" value={role} disabled={cartDisabled} onChange={event => {
            const value = event.target.value
            if (value === 'GUEST' || value === 'CUSTOMER' || value === 'ADMIN') onSwitchRole(value)
          }}>
            <option value="GUEST">Guest</option><option value="CUSTOMER">Customer</option><option value="ADMIN">Admin</option>
          </Select>
        </div>
        <UserMenu user={user} onLogout={onLogout} />
        <Button variant="icon" className="cart-trigger relative" disabled={cartDisabled} aria-haspopup="dialog" aria-label={`Open bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`} onClick={onOpenCart}>
          <ShoppingBag size={20} />{itemCount > 0 && <span className="cart-count" aria-hidden="true">{itemCount}</span>}
        </Button>
      </div>
    </Container>
  </header>
}
