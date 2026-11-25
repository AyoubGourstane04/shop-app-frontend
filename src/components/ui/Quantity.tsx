import { Minus, Plus } from 'lucide-react'
import { Button } from './Button'

interface QuantityProps { value: number; max: number; label: string; onChange: (value: number) => void }

export function Quantity({ value, max, label, onChange }: QuantityProps) {
  return <div className="quantity" role="group" aria-label={label}>
    <Button variant="icon" aria-label={`Decrease ${label}`} disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={16} /></Button>
    <span aria-live="polite">{value}</span>
    <Button variant="icon" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={16} /></Button>
  </div>
}
