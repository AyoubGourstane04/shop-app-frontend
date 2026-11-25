import type { HTMLAttributes } from 'react'

interface ContainerProps extends HTMLAttributes<HTMLDivElement> {}

export function Container({ className = '', ...props }: ContainerProps) {
  return <div className={`container-shell ${className}`} {...props} />
}
