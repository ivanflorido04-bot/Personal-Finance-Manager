import { type ReactNode } from 'react'

import { cn } from '@/lib/cn'

interface PageHeaderProps {
  title: string
  eyebrow?: ReactNode
  actions?: ReactNode
  className?: string
}

/** Título grande al estilo iOS ("Large Title"). */
export function PageHeader({ title, eyebrow, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('mb-6 flex items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-0.5 text-[13px] font-semibold tracking-wide text-label-2 uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[30px] leading-[1.15] font-bold tracking-[-0.025em] text-balance md:text-[34px]">
          {title}
        </h1>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pb-1">{actions}</div>}
    </header>
  )
}
