import { type LucideIcon } from 'lucide-react'
import { type ReactNode } from 'react'

import { cn } from '@/lib/cn'
import { tintStyle } from '@/lib/tint'
import { type ColorKey } from '@/types/models'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  color?: ColorKey
  compact?: boolean
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  color = 'accent',
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center text-center',
        compact ? 'px-4 py-6' : 'px-6 py-14',
        className,
      )}
    >
      <span
        style={tintStyle(color)}
        className={cn(
          'mb-4 inline-flex items-center justify-center rounded-full tinted',
          compact ? 'size-12 [&_svg]:size-6' : 'size-16 [&_svg]:size-8',
        )}
      >
        <Icon strokeWidth={1.75} />
      </span>
      <h3 className="text-[17px] font-semibold">{title}</h3>
      <p className="mt-1 max-w-xs text-[15px] text-label-2">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
