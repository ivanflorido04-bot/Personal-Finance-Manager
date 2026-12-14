import { type ComponentProps } from 'react'

import { cn } from '@/lib/cn'

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section
      className={cn('rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200', className)}
      {...props}
    />
  )
}

export function CardTitle({ className, children, ...props }: ComponentProps<'h2'>) {
  return (
    <h2 className={cn('text-sm font-medium text-slate-500', className)} {...props}>
      {children}
    </h2>
  )
}
