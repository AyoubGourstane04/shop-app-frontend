import { ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CartItem, CartSummary as Totals } from '../../types/cart'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Modal } from '../ui/Modal'
import { CartItemRow } from './CartItemRow'
import { CartSummary } from './CartSummary'

interface CartDrawerProps {
  items: CartItem[]
  summary: Totals
  stockCheckError: boolean
  open: boolean
  navigated: boolean
  onClose: () => void
  onNavigate: () => void
  onQuantityChange: (id: string, quantity: number) => void
  onRemove: (id: string) => void
}

export function CartDrawer({ items, summary, stockCheckError, open, navigated, onClose, onNavigate, onQuantityChange, onRemove }: CartDrawerProps) {
  return <Modal id="cart-drawer" title="Your bag" open={open} onClose={onClose} drawer navigated={navigated}>
    {items.length === 0 ? <div className="modal-scroll">
      <EmptyState icon={<ShoppingBag size={36} />} title="Your bag is empty" description="Explore the collection and add something you'll wear on repeat."
        action={<Button onClick={onClose}>Continue shopping</Button>} />
    </div> : <>
      <div className="modal-scroll">
        <ul aria-label="Bag items">{items.map(item => <CartItemRow key={item.product.id} item={item} onChange={onQuantityChange} onRemove={onRemove} onView={onNavigate} />)}</ul>
      </div>
      <div className="modal-footer">
        <CartSummary summary={summary} />
        {stockCheckError && <p role="status" className="form-feedback mt-3">Some bag stock could not be verified.</p>}
        <Link className="button button-primary mt-4 w-full" to="/checkout" onClick={onNavigate}>Proceed to checkout</Link>
        <Button variant="secondary" className="mt-2 w-full" onClick={onClose}>Continue shopping</Button>
      </div>
    </>}
  </Modal>
}
