import { useEffect, useRef, useState } from 'react'
import { UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import type { UserProfile } from '../../types/user'
import { Button } from '../ui/Button'

interface UserMenuProps { user: UserProfile | null; onLogout: () => void }

export function UserMenu({ user, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()

  useEffect(() => { setOpen(false) }, [pathname, user?.id])
  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  if (!user) return <Link to="/login" className="icon-button nav-signin" aria-label="Sign in"><UserRound size={19} /><span>Sign in</span></Link>

  return <div ref={root} className="user-menu" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }} onKeyDown={event => {
    if (event.key === 'Escape' && open) { setOpen(false); trigger.current?.focus() }
  }}>
    <button ref={trigger} type="button" className="icon-button" aria-label="User account menu" aria-expanded={open}
      aria-controls="user-menu-options" onClick={() => setOpen(!open)}>
      <span className="user-initials" aria-hidden="true">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" />
        ) : (
          ((user.firstName?.[0] || user.email[0]) + (user.lastName?.[0] || '')).toUpperCase()
        )}
      </span>
    </button>
    <div id="user-menu-options" className="user-menu-panel portal-panel" hidden={!open}>
      <div className="user-menu-identity">
        <p className="font-extrabold">{user.firstName} {user.lastName}</p>
        <p className="text-muted text-sm">{user.email}</p>
      </div>
      {user.role === 'ADMIN' && <><Link to="/admin" onClick={() => setOpen(false)}>Admin portal</Link><Link to="/" onClick={() => setOpen(false)}>Storefront</Link></>}
      <Link to="/account" onClick={() => setOpen(false)}>My account</Link>
      <Link to="/account/orders" onClick={() => setOpen(false)}>Order history</Link>
      <Button variant="icon" onClick={() => { setOpen(false); onLogout() }}>Sign out</Button>
    </div>
  </div>
}
