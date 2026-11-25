import type { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
}

export function Input({ id, label, error, className = '', ...props }: InputProps) {
  return <div className={className}>
    <label htmlFor={id} className="mb-1.5 block text-sm font-bold">{label}</label>
    <input {...props} id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : props['aria-describedby']} />
    {error && <p className="text-danger mt-1 text-sm" id={`${id}-error`}>{error}</p>}
  </div>
}
