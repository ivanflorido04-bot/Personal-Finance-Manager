import { CalendarClock, Tag } from 'lucide-react'

import { formatShortDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { STALE_PRICE_DAYS } from '@/lib/portfolio'
import { type Investment, type InvestmentPlan } from '@/types/models'

export interface DueContribution {
  plan: InvestmentPlan
  investment: Investment
  date: string
}

interface PortfolioNoticesProps {
  due: readonly DueContribution[]
  staleCount: number
  onApply: (item: DueContribution) => void
  onSkip: (item: DueContribution) => void
  onUpdatePrices: () => void
}

/** Avisos de la Cartera: aportaciones que tocan y precios sin actualizar. */
export function PortfolioNotices({
  due,
  staleCount,
  onApply,
  onSkip,
  onUpdatePrices,
}: PortfolioNoticesProps) {
  if (due.length === 0 && staleCount === 0) return null
  return (
    <div className="space-y-2.5">
      {due.map((item) => (
        <div
          key={`${item.plan.id}-${item.date}`}
          className="flex flex-wrap items-center gap-3 rounded-[20px] bg-surface px-4 py-3.5 shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent)_28%,transparent)]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-accent/11 text-accent">
            <CalendarClock className="size-5" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-pretty">
              Toca invertir {formatMoney(item.plan.amount)} en{' '}
              {item.investment.symbol || item.investment.name}
            </p>
            <p className="mt-0.5 text-footnote text-label-2">
              Aportación del {formatShortDate(item.date).toLowerCase()}
            </p>
          </div>
          <div className="ml-auto flex shrink-0 gap-1.5 max-sm:w-full max-sm:justify-end">
            <button
              type="button"
              onClick={() => {
                onSkip(item)
              }}
              className="cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-semibold text-label-2 transition-colors hover:bg-fill-2"
            >
              Omitir
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(item)
              }}
              className="cursor-pointer rounded-full bg-accent/11 px-3 py-1.5 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/16"
            >
              Apuntar
            </button>
          </div>
        </div>
      ))}
      {staleCount > 0 && (
        <button
          type="button"
          onClick={onUpdatePrices}
          className="flex w-full cursor-pointer items-center gap-3 rounded-[20px] bg-orange/8 px-4 py-3.5 text-left shadow-[0_0_0_1px_color-mix(in_oklab,var(--orange)_22%,transparent)] transition-transform duration-200 ease-ios active:scale-[0.98]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-orange/14 text-orange">
            <Tag className="size-5" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">
              {staleCount === 1
                ? '1 precio sin actualizar'
                : `${String(staleCount)} precios sin actualizar`}
            </p>
            <p className="mt-0.5 text-footnote text-label-2">
              Llevan más de {STALE_PRICE_DAYS} días: el valor de tu cartera puede no ser el real
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-orange/14 px-3 py-1.5 text-[13px] font-semibold text-orange">
            Actualizar
          </span>
        </button>
      )}
    </div>
  )
}
