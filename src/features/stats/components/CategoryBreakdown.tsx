import { ChevronLeft, ChevronRight, PieChart } from 'lucide-react'

import { EmptyState, IconTile, Money, ProgressBar } from '@/components/ui'
import { getCategory } from '@/features/transactions'
import { formatMonth } from '@/lib/dates'
import { type CategoryTotal } from '@/lib/finance'
import { formatPercent } from '@/lib/format'

interface CategoryBreakdownProps {
  month: string
  totals: CategoryTotal[]
  canPrev: boolean
  canNext: boolean
  onPrev: () => void
  onNext: () => void
}

export function CategoryBreakdown({
  month,
  totals,
  canPrev,
  canNext,
  onPrev,
  onNext,
}: CategoryBreakdownProps) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrev}
          disabled={!canPrev}
          aria-label="Mes anterior"
          className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-fill-2 text-label-2 transition-[color,background-color,transform] duration-200 hover:bg-fill hover:text-label active:scale-90 disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft className="size-4" strokeWidth={2.5} />
        </button>
        <p
          key={month}
          className="animate-[fade-up_300ms_var(--ease-out-soft)] text-[15px] font-semibold"
        >
          {formatMonth(month)}
        </p>
        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          aria-label="Mes siguiente"
          className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-fill-2 text-label-2 transition-[color,background-color,transform] duration-200 hover:bg-fill hover:text-label active:scale-90 disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight className="size-4" strokeWidth={2.5} />
        </button>
      </div>

      {totals.length === 0 ? (
        <EmptyState
          compact
          icon={PieChart}
          color="gray"
          title="Sin gastos este mes"
          description="Cuando registres gastos verás aquí en qué se te va el dinero."
        />
      ) : (
        <ul key={month} className="space-y-4">
          {totals.map(({ categoryId, amount, share }) => {
            const category = getCategory(categoryId)
            return (
              <li key={categoryId} className="flex items-center gap-3">
                <IconTile icon={category.icon} color={category.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[15px]">
                    <span className="truncate">{category.name}</span>
                    <span className="shrink-0">
                      <Money cents={amount} className="font-semibold" />
                      <span className="ml-2 inline-block w-10 text-right text-[13px] tabular text-label-2">
                        {formatPercent(share)}
                      </span>
                    </span>
                  </div>
                  <ProgressBar
                    value={share}
                    color={category.color}
                    label={`${category.name}: ${formatPercent(share)}`}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
