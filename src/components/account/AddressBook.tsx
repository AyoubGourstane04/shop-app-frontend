import { useState } from 'react'
import { MapPin, Plus } from 'lucide-react'
import type { SavedAddress } from '../../types/portal'
import type { UserProfile } from '../../types/user'
import { mockId } from '../../utils/mockId'
import { emptyShipping, validateShipping } from '../../utils/validateShipping'
import { ShippingFields } from '../checkout/ShippingFields'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Modal } from '../ui/Modal'

interface AddressBookProps {
  addresses: SavedAddress[]
  user: UserProfile
  onSave: (address: SavedAddress) => void
  onDelete: (id: string) => void
}

export function AddressBook({ addresses, user, onSave, onDelete }: AddressBookProps) {
  const [editing, setEditing] = useState<SavedAddress | null>(null)
  const [deleting, setDeleting] = useState<SavedAddress | null>(null)
  const [open, setOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [existing, setExisting] = useState(false)

  function edit(address?: SavedAddress) {
    setAttempted(false)
    setExisting(Boolean(address))
    setEditing(address ?? {
      id: mockId(), primary: addresses.length === 0,
      shipping: { ...emptyShipping, firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone ?? '' },
    })
    setOpen(true)
  }

  return <>
    <div className="portal-row mb-4"><h2>Saved addresses</h2><Button onClick={() => edit()}><Plus size={16} />Add new address</Button></div>
    {addresses.length ? <div className="address-grid">
      {addresses.map(address => <article className="portal-panel portal-tile portal-fields" key={address.id}>
        <div className="portal-row"><MapPin size={19} aria-hidden="true" />{address.primary && <Badge>Default Shipping</Badge>}</div>
        <address className="not-italic text-muted">
          <strong className="portal-ink">{address.shipping.firstName} {address.shipping.lastName}</strong><br />
          {address.shipping.address}<br />{address.shipping.city}, {address.shipping.postalCode}<br />{address.shipping.country}
        </address>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" aria-label={`Edit ${address.shipping.address}`} onClick={() => edit(address)}>Edit</Button>
          <Button variant="secondary" className="text-danger" aria-label={`Delete ${address.shipping.address}`} onClick={() => { setDeleting(address); setConfirmOpen(true) }}>Delete</Button>
        </div>
      </article>)}
    </div> : <EmptyState icon={<MapPin size={30} />} title="No saved addresses" description="Add a shipping address to keep it on hand." action={<Button onClick={() => edit()}>Add an address</Button>} />}
    <Modal id="address-editor" title={existing ? 'Edit address' : 'Add new address'} open={open} onClose={() => setOpen(false)}>
      {editing && <form className="portal-fields" noValidate onSubmit={event => {
        event.preventDefault()
        setAttempted(true)
        if (Object.keys(validateShipping(editing.shipping)).length) return
        onSave({ ...editing, shipping: {
          firstName: editing.shipping.firstName.trim(), lastName: editing.shipping.lastName.trim(),
          email: editing.shipping.email.trim(), phone: editing.shipping.phone.trim(), address: editing.shipping.address.trim(),
          city: editing.shipping.city.trim(), postalCode: editing.shipping.postalCode.trim(), country: editing.shipping.country.trim(),
        } })
        setOpen(false)
      }}>
        <ShippingFields prefix="saved-" shipping={editing.shipping} errors={attempted ? validateShipping(editing.shipping) : {}}
          onChange={(key, value) => setEditing({ ...editing, shipping: { ...editing.shipping, [key]: value } })} />
        <label className="check-label"><input type="checkbox" checked={editing.primary} disabled={editing.primary && !addresses.some(address => address.primary && address.id !== editing.id)}
          onChange={event => setEditing({ ...editing, primary: event.target.checked })} />Default shipping address</label>
        <Button type="submit">Save address</Button>
      </form>}
    </Modal>
    <Modal id="address-delete" title="Delete saved address?" open={confirmOpen} onClose={() => setConfirmOpen(false)}>
      {deleting && <><p className="text-muted">{deleting.shipping.address}, {deleting.shipping.city}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Keep address</Button>
          <Button onClick={() => { onDelete(deleting.id); setConfirmOpen(false) }}>Delete address</Button>
        </div></>}
    </Modal>
  </>
}
