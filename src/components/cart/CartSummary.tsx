import type { CartSummary as Totals } from '../../types/cart'
import { formatCurrency } from '../../utils/formatCurrency'

interface CartSummaryProps { summary: Totals; label?: string }

export function CartSummary({ summary, label = 'Subtotal' }: CartSummaryProps) {
  return <div className="total-line" aria-live="polite">
    <span>{label}</span><strong>{formatCurrency(summary.subtotal, summary.currency)}</strong>
  </div>
}
