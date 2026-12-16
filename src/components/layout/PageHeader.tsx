import { type ReactNode } from 'react'

import { cn } from '@/lib/cn'

interface PageHeaderProps {
  title: string
  eyebrow?: ReactNode
  actions?: ReactNode
  className?: string
}

/** Título grande de página, con una línea pequeña encima opcional. */
export function PageHeader({ title, eyebrow, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('mb-7 flex items-end justify-between gap-4 md:mb-9', className)}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 overline">{eyebrow}</p>}
        <h1 className="text-title font-semibold text-balance md:text-[34px]">{title}</h1>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pb-0.5">{actions}</div>}
    </header>
  )
}
