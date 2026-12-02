import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import { inventoryApi } from '../../api/inventory'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { stockQuantity } from './ProductForm'

async function initializeIfMissing(productId: string, quantity: number) {
  if (await inventoryApi.getRecord(productId)) return 'exists'
  try {
    await inventoryApi.initialize(productId, quantity)
    return 'initialized'
  } catch (error) {
    if (error instanceof ApiError && error.status === 409 && await inventoryApi.getRecord(productId)) return 'exists'
    throw error
  }
}

export function InitializeInventory({ productId, initialQuantity, onDone }: {
  productId: string
  initialQuantity?: number
  onDone: (result: 'initialized' | 'exists') => void
}) {
  const pending = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const quantity = stockQuantity(String(new FormData(event.currentTarget).get('quantity') ?? ''))
    if (quantity === undefined) return setError('Enter a whole number from 0 to 2,147,483,647.')
    pending.current = true
    setBusy(true)
    setError('')
    try {
      onDone(await initializeIfMissing(productId, quantity))
    } catch {
      setError('Initialization could not be confirmed. Retrying checks for an existing record first.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return <form onSubmit={submit} className="portal-fields">
    <Input label="Initial quantity" id={`initialize-${productId}`} name="quantity" type="number" min={0} max={2147483647} step={1}
      defaultValue={initialQuantity} required disabled={busy} />
    <Button type="submit" variant="secondary" disabled={busy}>{busy ? 'Checking inventory…' : 'Initialize stock'}</Button>
    {error && <p role="alert" className="text-danger">{error}</p>}
  </form>
}

