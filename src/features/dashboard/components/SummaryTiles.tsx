import { PiggyBank, Receipt, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'

import { Money, StatTile } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatMonth, lastMonthKeys } from '@/lib/dates'
import { getMonthSummary } from '@/lib/finance'
import { formatPercent } from '@/lib/format'
import { useBalances, useFinanceStore } from '@/store'

export function SummaryTiles() {
  const { saved } = useBalances()
  const goalsCount = useFinanceStore((s) => s.goals.length)
  const transactions = useFinanceStore((s) => s.transactions)

  const { current, previous } = useMemo(() => {
    const [prevKey = '', currentKey = ''] = lastMonthKeys(2)
    return {
      current: getMonthSummary(transactions, currentKey),
      previous: getMonthSummary(transactions, prevKey),
    }
  }, [transactions])

  const change = previous.expense > 0 ? current.expense / previous.expense - 1 : null

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4">
      <StatTile
        label="Ahorrado"
        icon={<PiggyBank className="size-4 text-label-3" strokeWidth={2} />}
        cents={saved}
        meta={
          goalsCount === 0
            ? 'Sin objetivos todavía'
            : `En ${goalsCount} ${goalsCount === 1 ? 'objetivo' : 'objetivos'}`
        }
      />
      <StatTile
        label={`Gastos de ${formatMonth(current.key).split(' ')[0]?.toLowerCase() ?? ''}`}
        icon={<Receipt className="size-4 text-label-3" strokeWidth={2} />}
        cents={current.expense}
        meta={
          change === null ? (
            current.income > 0 ? (
              <>
                Ingresos: <Money cents={current.income} />
              </>
            ) : (
              'Este mes'
            )
          ) : (
            <span
              className={cn(
                'inline-flex items-center gap-1 font-medium',
                change > 0 ? 'text-red' : 'text-green',
              )}
            >
              {change > 0 ? (
                <TrendingUp className="size-3.5 shrink-0" />
              ) : (
                <TrendingDown className="size-3.5 shrink-0" />
              )}
              {formatPercent(Math.abs(change))} {change > 0 ? 'más' : 'menos'} que el mes pasado
            </span>
          )
        }
      />
    </div>
  )
}
