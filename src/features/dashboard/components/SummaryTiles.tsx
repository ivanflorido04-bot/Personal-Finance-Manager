import { TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'

import { Card, Money } from '@/components/ui'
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
      <Card className="p-4 md:p-5">
        <p className="text-[13px] font-medium text-label-2">Ahorrado</p>
        <Money cents={saved} className="mt-1 block text-[22px] font-semibold md:text-[26px]" />
        <p className="mt-1 text-[13px] text-label-2">
          {goalsCount === 0
            ? 'Sin objetivos todavía'
            : `En ${goalsCount} ${goalsCount === 1 ? 'objetivo' : 'objetivos'}`}
        </p>
      </Card>
      <Card className="p-4 md:p-5">
        <p className="text-[13px] font-medium text-label-2">
          Gastos de {formatMonth(current.key).split(' ')[0]?.toLowerCase()}
        </p>
        <Money
          cents={current.expense}
          className="mt-1 block text-[22px] font-semibold md:text-[26px]"
        />
        {change === null ? (
          <p className="mt-1 text-[13px] text-label-2">
            {current.income > 0 ? (
              <>
                Ingresos: <Money cents={current.income} />
              </>
            ) : (
              'Este mes'
            )}
          </p>
        ) : (
          <p
            className={cn(
              'mt-1 flex items-center gap-1 text-[13px] font-medium',
              change > 0 ? 'text-red' : 'text-green',
            )}
          >
            {change > 0 ? (
              <TrendingUp className="size-3.5" />
            ) : (
              <TrendingDown className="size-3.5" />
            )}
            {formatPercent(Math.abs(change))} {change > 0 ? 'más' : 'menos'} que el mes pasado
          </p>
        )}
      </Card>
    </div>
  )
}
