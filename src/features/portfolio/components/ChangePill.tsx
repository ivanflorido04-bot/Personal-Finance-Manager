import { cn } from '@/lib/cn'
import { formatReturn } from '@/lib/portfolio'

/** Rentabilidad con signo en una cápsula verde o roja, como en Bolsa. */
export function ChangePill({ ratio, className }: { ratio: number | null; className?: string }) {
  if (ratio === null) return null
  return (
    <span
      className={cn(
        'inline-flex h-6 min-w-[66px] items-center justify-center rounded-[7px] px-2 text-[13px] font-semibold tabular text-white',
        ratio >= 0 ? 'bg-green' : 'bg-red',
        className,
      )}
    >
      {formatReturn(ratio)}
    </span>
  )
}
