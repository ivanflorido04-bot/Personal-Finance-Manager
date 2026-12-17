import { cn } from '@/lib/cn'
import { formatMonth } from '@/lib/dates'
import { formatMoney } from '@/lib/money'

interface MonthBarsProps {
  /** Claves "2026-03" en orden. */
  months: readonly string[]
  values: readonly number[]
  label: string
  /** Clase de color para las barras positivas. */
  tone?: string
}

/** Barras pequeñas por mes (las negativas, hacia abajo y en gris), con la inicial debajo. */
export function MonthBars({ months, values, label, tone = 'bg-accent' }: MonthBarsProps) {
  const max = Math.max(...values.map((v) => Math.abs(v)), 1)
  const hasNegative = values.some((v) => v < 0)
  return (
    <div>
      <div role="img" aria-label={label} className="flex h-14 items-end gap-1">
        {values.map((v, i) => (
          <span
            key={months[i]}
            title={`${formatMonth(months[i] ?? '')}: ${formatMoney(v, { sign: v < 0 })}`}
            className={cn(
              'min-h-[3px] flex-1 rounded-[3px]',
              v > 0 ? tone : v < 0 ? 'bg-label-3/40' : 'bg-fill',
            )}
            style={{ height: `${(Math.abs(v) / max) * (hasNegative ? 80 : 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex gap-1 text-[10px] text-label-3">
        {months.map((m) => (
          <span key={m} className="flex-1 text-center">
            {formatMonth(m, 'short').charAt(0)}
          </span>
        ))}
      </div>
    </div>
  )
}
