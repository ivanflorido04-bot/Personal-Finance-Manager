import { ChevronRight } from 'lucide-react'
import { type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'

import { cn } from '@/lib/cn'

/** Lista agrupada "inset" al estilo de los Ajustes de iOS. */
export function ListGroup({ className, ...props }: ComponentProps<'ul'>) {
  return (
    <ul
      className={cn('overflow-hidden rounded-[20px] bg-surface shadow-card', className)}
      {...props}
    />
  )
}

interface ListRowProps {
  leading?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  trailing?: ReactNode
  chevron?: boolean
  onClick?: () => void
  to?: string
  destructive?: boolean
  className?: string
}

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  chevron = false,
  onClick,
  to,
  destructive = false,
  className,
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <div className="flex min-w-0 flex-1 items-center gap-3 self-stretch border-b border-separator py-3.5 pr-4 group-last/row:border-b-0">
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              'truncate text-[15px] leading-tight font-medium tracking-[-0.012em]',
              destructive && 'text-red',
            )}
          >
            {title}
          </div>
          {subtitle && (
            <div className="mt-1 truncate text-footnote leading-tight text-label-2">{subtitle}</div>
          )}
        </div>
        {trailing && <div className="shrink-0 text-right">{trailing}</div>}
        {chevron && (
          <ChevronRight
            className="size-4 shrink-0 text-label-3 transition-transform duration-200 ease-ios group-hover/row:translate-x-0.5"
            strokeWidth={2.5}
          />
        )}
      </div>
    </>
  )

  const rowClass = cn(
    'flex w-full items-center gap-3 pl-4 text-left',
    (onClick ?? to) &&
      'cursor-pointer transition-colors duration-200 hover:bg-fill-2 focus-visible:-outline-offset-2 active:bg-fill',
    className,
  )

  return (
    <li className="group/row">
      {to ? (
        <Link to={to} className={rowClass}>
          {content}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={rowClass}>
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  )
}
