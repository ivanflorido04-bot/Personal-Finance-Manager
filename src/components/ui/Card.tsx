import { type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'

import { cn } from '@/lib/cn'

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section className={cn('rounded-[22px] bg-surface p-5 shadow-card', className)} {...props} />
  )
}

interface SectionHeaderProps {
  title: string
  action?: { label: string; to: string } | undefined
  className?: string
  children?: ReactNode
}

/** Título de sección estilo iOS, con enlace opcional ("Ver todo"). */
export function SectionHeader({ title, action, className, children }: SectionHeaderProps) {
  return (
    <div className={cn('mb-2.5 flex items-end justify-between gap-3 px-1', className)}>
      <h2 className="text-[20px] font-bold tracking-tight">{title}</h2>
      {children}
      {action && (
        <Link
          to={action.to}
          className="flex items-center text-[15px] font-medium text-accent transition-opacity hover:opacity-70"
        >
          {action.label}
          <ChevronRight className="size-4" strokeWidth={2.5} />
        </Link>
      )}
    </div>
  )
}
