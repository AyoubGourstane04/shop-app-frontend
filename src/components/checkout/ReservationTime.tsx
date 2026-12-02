import { useEffect, useState } from 'react'

export function ReservationTime({ expiresAt }: { expiresAt: string }) {
  const [now, setNow] = useState(Date.now)
  const deadline = Date.parse(expiresAt)

  useEffect(() => {
    if (!Number.isFinite(deadline)) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [deadline])

  if (!Number.isFinite(deadline)) return null
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000))
  const remaining = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  return <p className="text-muted mb-3 text-sm">
    {seconds ? 'Estimated reservation time left ' + remaining : 'Reservation time has elapsed. Check the order status to confirm.'}
  </p>
}
