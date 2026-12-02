import { useState, type FormEvent } from 'react'
import { inventoryApi, type InventoryAdjustmentRequest } from '../../api/inventory'
import { ApiError, getStoredToken } from '../../api/client'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface PendingAdjustment { key: string; request: InventoryAdjustmentRequest }

export function AdjustInventory({ productId, adminId, inFlight, onApplied }: {
  productId: string
  adminId: string
  inFlight: Set<string>
  onApplied: () => void
}) {
  const storageKey = 'form-field-inventory-adjustment:' + adminId + ':' + productId
  function readPending(): PendingAdjustment | null {
    const saved = sessionStorage.getItem(storageKey)
    return saved ? JSON.parse(saved) as PendingAdjustment : null
  }
  const [pending, setPending] = useState<PendingAdjustment | null>(() => {
    try { return readPending() } catch { return null }
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.has(storageKey)) return
    setError('')
    const jwt = getStoredToken()
    if (!jwt) return setError('Sign in as an administrator to adjust stock.')
    let attempt: PendingAdjustment
    try {
      const existing = readPending()
      if (existing) attempt = existing
      else {
        const fields = new FormData(event.currentTarget)
        const delta = Number(fields.get('delta'))
        const reason = String(fields.get('reason') ?? '').trim()
        if (!Number.isInteger(delta) || !delta || delta < -2147483648 || delta > 2147483647) {
          return setError('Enter a nonzero whole number within the supported quantity range.')
        }
        if (!reason || reason.length > 500) return setError('Enter a reason of 1 to 500 characters.')
        attempt = { key: crypto.randomUUID(), request: { delta, reason } }
        sessionStorage.setItem(storageKey, JSON.stringify(attempt))
      }
    } catch {
      setError('Browser session storage is required to safely retry stock adjustments.')
      return
    }

    setPending(attempt)
    inFlight.add(storageKey)
    setBusy(true)
    try {
      await inventoryApi.adjust(productId, attempt.request, attempt.key, jwt)
      sessionStorage.removeItem(storageKey)
      setPending(null)
      onApplied()
    } catch (failure) {
      if (failure instanceof ApiError && ([400, 404].includes(failure.status) ||
          (failure.status === 409 && failure.message === 'Adjustment would result in invalid stock'))) {
        sessionStorage.removeItem(storageKey)
        setPending(null)
        setError(failure.status === 404 ? 'Inventory could not be found. Refresh the record.'
          : failure.status === 409 ? 'The adjustment exceeds available stock or the supported inventory limit.'
          : 'The server rejected the adjustment. Check the quantity and reason.')
      } else if (failure instanceof ApiError && [401, 403].includes(failure.status)) {
        setError('Administrator authorization is required. Retry this adjustment after signing in.')
      } else if (failure instanceof ApiError && failure.status === 409 && failure.message === 'Idempotency key already used') {
        setError('The adjustment key conflicts with another request. Ask the backend owner to verify this adjustment.')
      } else {
        setError('The adjustment could not be confirmed. Retry the same adjustment to check its result.')
      }
    } finally {
      inFlight.delete(storageKey)
      setBusy(false)
    }
  }

  return <form className="portal-fields" onSubmit={submit}>
    {pending ? <div className="text-sm">
      <p>Pending confirmation for {pending.request.delta > 0 ? '+' : ''}{pending.request.delta} available units.</p>
      <p className="break-words">{pending.request.reason}</p>
    </div> : <>
      <Input id={'adjust-delta-' + productId} label="Change in available units" name="delta" type="number"
        min={-2147483648} max={2147483647} step={1} required />
      <label className="text-sm font-bold">Reason
        <textarea name="reason" className="field mt-1" rows={2} maxLength={500} required />
      </label>
    </>}
    <Button type="submit" variant="secondary" disabled={busy}>{busy ? 'Checking adjustment…' : pending ? 'Retry adjustment' : 'Adjust stock'}</Button>
    {error && <p role="alert" className="text-danger">{error}</p>}
  </form>
}
