import { ChevronRight } from 'lucide-react'
import { type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'

import { cn } from '@/lib/cn'
import { type Cents } from '@/lib/money'

import { Money } from './Money'

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return (
    <section className={cn('rounded-[24px] bg-surface p-5 shadow-card', className)} {...props} />
  )
}

interface SectionHeaderProps {
  title: string
  action?: { label: string; to: string } | undefined
  className?: string
  children?: ReactNode
}

/** Título de sección discreto, con enlace opcional ("Ver todo"). */
export function SectionHeader({ title, action, className, children }: SectionHeaderProps) {
  return (
    <div className={cn('mb-3 flex items-center justify-between gap-3 px-1', className)}>
      <h2 className="text-headline font-semibold">{title}</h2>
      {children}
      {action && (
        <Link
          to={action.to}
          className="group -mr-1.5 flex items-center gap-0.5 rounded-full py-1 pr-1.5 pl-2.5 text-footnote font-medium text-label-2 transition-colors hover:bg-fill-2 hover:text-label"
        >
          {action.label}
          <ChevronRight
            className="size-3.5 transition-transform duration-200 ease-ios group-hover:translate-x-0.5"
            strokeWidth={2.5}
          />
        </Link>
      )}
    </div>
  )
}

interface StatTileProps {
  label: ReactNode
  /** Importe en céntimos; si se pasa `value`, se muestra eso en su lugar. */
  cents?: Cents
  value?: ReactNode
  meta?: ReactNode
  icon?: ReactNode
  className?: string
  valueClassName?: string
}

/** Cifra resumida (etiqueta, valor animado y una línea de contexto). */
export function StatTile({
  label,
  cents,
  value,
  meta,
  icon,
  className,
  valueClassName,
}: StatTileProps) {
  return (
    <Card className={cn('flex min-w-0 flex-col p-4 md:p-5', className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-footnote font-medium text-pretty break-words text-label-2">
          {label}
        </p>
        {icon}
      </div>
      <div
        className={cn(
          'mt-2 truncate text-[20px] leading-tight font-semibold tracking-[-0.025em] md:text-[24px]',
          valueClassName,
        )}
      >
        {value ?? (cents !== undefined && <Money cents={cents} animate />)}
      </div>
      {meta && <div className="mt-1.5 text-footnote text-pretty text-label-2">{meta}</div>}
    </Card>
  )
}
