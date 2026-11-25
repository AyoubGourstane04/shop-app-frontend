import type { ReactNode } from 'react'

interface EmptyStateProps { title: string; description: string; action: ReactNode; icon?: ReactNode }

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-14 text-center">
    {icon}<h2>{title}</h2><p className="text-muted">{description}</p>{action}
  </div>
}
