import { ArrowDownLeft, ArrowUpRight, PiggyBank, TrendingDown, TrendingUp } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'

import { Card, HeroMoney, Money, Sparkline } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatMonth, lastMonthKeys, monthKey } from '@/lib/dates'
import { getMonthlySeries } from '@/lib/finance'
import { tintStyle } from '@/lib/tint'
import { type ColorKey } from '@/types/models'
import { useBalances, useFinanceStore, useFreeToSpend } from '@/store'

interface BalanceCardProps {
  onIncome: () => void
  onExpense: () => void
  onSave: () => void
}

function QuickAction({
  label,
  icon,
  color,
  onClick,
}: {
  label: string
  icon: ReactNode
  color: ColorKey
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={tintStyle(color)}
      className="group flex h-12 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-[15px] bg-fill-2 px-1.5 text-[14px] font-semibold shadow-[inset_0_0_0_1px_var(--separator)] transition-[background-color,transform] duration-200 ease-ios hover:bg-fill active:scale-[0.96] active:duration-100 max-[379px]:gap-1.5 max-[379px]:text-[13px]"
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full tinted transition-transform duration-300 ease-ios group-hover:scale-110 [&_svg]:size-3.5">
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  )
}

/** "2 compras y 3 gastos fijos de los próximos 30 días", según lo que haya. */
function reservedLabel(purchases: number, fixed: number) {
  const parts = [
    purchases > 0 ? (purchases === 1 ? 'una compra' : `${purchases} compras`) : null,
    fixed > 0 ? (fixed === 1 ? 'un gasto fijo' : `${fixed} gastos fijos`) : null,
  ].filter(Boolean)
  return `${parts.join(' y ')} de los próximos 30 días`
}

/** Evolución del dinero total en los últimos meses (desde el primer movimiento). */
function useTrend() {
  const transactions = useFinanceStore((s) => s.transactions)
  return useMemo(() => {
    const first = transactions.reduce<string | null>(
      (min, t) => (min === null || t.date < min ? t.date : min),
      null,
    )
    const keys = lastMonthKeys(6).filter((k) => first === null || k >= monthKey(first))
    const series = getMonthlySeries(transactions, keys)
    const start = series[0]
    const end = series.at(-1)
    return {
      values: series.map((p) => p.total),
      delta: start && end ? end.total - start.total : 0,
      since: start ? formatMonth(start.key, 'short').toLowerCase() : '',
    }
  }, [transactions])
}

export function BalanceCard({ onIncome, onExpense, onSave }: BalanceCardProps) {
  const { available } = useBalances()
  const { free, reserved, upcomingCount, fixedCount } = useFreeToSpend()
  const trend = useTrend()
  const hasTrend = trend.values.length > 1

  return (
    <Card className="relative overflow-hidden p-6 surface-hero md:p-7">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[14px] font-medium text-label-2">Dinero disponible</p>
        {hasTrend && trend.delta !== 0 && (
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap',
              trend.delta > 0 ? 'bg-green/12 text-green' : 'bg-red/12 text-red',
            )}
          >
            {trend.delta > 0 ? (
              <TrendingUp className="size-3.5" strokeWidth={2.25} />
            ) : (
              <TrendingDown className="size-3.5" strokeWidth={2.25} />
            )}
            <Money cents={trend.delta} sign />
            <span className="font-medium opacity-70">desde {trend.since}</span>
          </span>
        )}
      </div>

      <HeroMoney
        cents={available}
        className="mt-2 text-[46px] leading-none tracking-[-0.045em] md:text-[60px]"
      />

      {reserved > 0 && (
        <p className="mt-3 text-[14px] text-pretty text-label-2">
          <Money cents={free} className="font-semibold text-label" /> libres tras reservar{' '}
          <Money cents={reserved} /> para {reservedLabel(upcomingCount, fixedCount)}
        </p>
      )}

      {hasTrend && (
        <Sparkline
          values={trend.values}
          className="-mx-1 mt-6 h-14 md:h-16"
          label="Evolución de tu dinero total en los últimos meses"
        />
      )}

      <div className={cn('grid grid-cols-3 gap-2', hasTrend ? 'mt-5' : 'mt-7')}>
        <QuickAction
          label="Ingreso"
          icon={<ArrowDownLeft strokeWidth={2.5} />}
          color="green"
          onClick={onIncome}
        />
        <QuickAction
          label="Gasto"
          icon={<ArrowUpRight strokeWidth={2.5} />}
          color="red"
          onClick={onExpense}
        />
        <QuickAction
          label="Ahorrar"
          icon={<PiggyBank strokeWidth={2.25} />}
          color="accent"
          onClick={onSave}
        />
      </div>
    </Card>
  )
}
