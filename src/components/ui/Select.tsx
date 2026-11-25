import { ChevronDown } from 'lucide-react'
import type { SelectHTMLAttributes } from 'react'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {}

export function Select({ className = '', ...props }: SelectProps) {
  return <span className="select-wrap"><select {...props} className={`field ${className}`} /><ChevronDown size={16} aria-hidden="true" /></span>
}
