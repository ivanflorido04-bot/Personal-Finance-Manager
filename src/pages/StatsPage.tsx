import { ChartColumn } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageHeader } from '@/components/layout'
import { Card, EmptyState, Money, SegmentedControl } from '@/components/ui'
import { BalanceChart } from '@/features/stats/components/BalanceChart'
import { CategoryBreakdown } from '@/features/stats/components/CategoryBreakdown'
import {
  IncomeExpenseChart,
  IncomeExpenseLegend,
} from '@/features/stats/components/IncomeExpenseChart'
import { INITIAL_BALANCE_CATEGORY } from '@/features/transactions'
import { formatMonth, lastMonthKeys, monthKey } from '@/lib/dates'
import { getExpensesByCategory, getMonthlySeries } from '@/lib/finance'
import { formatPercent } from '@/lib/format'
import { useFinanceStore } from '@/store'

type Period = '6' | '12'

export function StatsPage() {
  const transactions = useFinanceStore((s) => s.transactions)
  const [period, setPeriod] = useState<Period>('6')

  const firstMonth = useMemo(
    () =>
      transactions.reduce<string | null>(
        (min, t) => (min === null || t.date < min ? t.date : min),
        null,
      ),
    [transactions],
  )

  const series = useMemo(() => {
    const keys = lastMonthKeys(Number(period)).filter(
      (k) => firstMonth === null || k >= monthKey(firstMonth),
    )
    return getMonthlySeries(transactions, keys)
  }, [transactions, period, firstMonth])

  const months = series.map((p) => p.key)
  const [monthIndex, setMonthIndex] = useState<number | null>(null)
  const selectedIndex = Math.min(monthIndex ?? months.length - 1, months.length - 1)
  const selectedMonth = months[selectedIndex] ?? lastMonthKeys(1)[0] ?? ''
  const byCategory = useMemo(
    () => getExpensesByCategory(transactions, selectedMonth),
    [transactions, selectedMonth],
  )

  const hasActivity = transactions.some((t) => t.categoryId !== INITIAL_BALANCE_CATEGORY)
  const current = series.at(-1)
  const first = series[0]

  return (
    <>
      <PageHeader title="Estadísticas" />

      {!hasActivity || !current || !first ? (
        <Card>
          <EmptyState
            icon={ChartColumn}
            color="indigo"
            title="Aún no hay datos"
            description="Las estadísticas se construyen con tus movimientos reales. Registra ingresos y gastos y vuelve en unos días."
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-3 md:gap-4">
            <Card className="p-4 md:p-5">
              <p className="text-[13px] font-medium text-label-2">Ingresos del mes</p>
              <Money
                cents={current.income}
                className="mt-1 block text-[17px] font-semibold md:text-[22px]"
              />
            </Card>
            <Card className="p-4 md:p-5">
              <p className="text-[13px] font-medium text-label-2">Gastos del mes</p>
              <Money
                cents={current.expense}
                className="mt-1 block text-[17px] font-semibold md:text-[22px]"
              />
            </Card>
            <Card className="p-4 md:p-5">
              <p className="text-[13px] font-medium text-label-2">Ahorro del mes</p>
              <p className="mt-1 text-[17px] font-semibold tabular md:text-[22px]">
                {current.savingsRate === null
                  ? '—'
                  : formatPercent(Math.max(-1, current.savingsRate))}
              </p>
            </Card>
          </div>

          <div className="flex justify-end">
            <SegmentedControl
              label="Periodo"
              value={period}
              onChange={(value) => {
                setPeriod(value)
                setMonthIndex(null)
              }}
              options={[
                { value: '6', label: '6 meses' },
                { value: '12', label: '12 meses' },
              ]}
              className="w-56"
            />
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
            <Card>
              <p className="text-[15px] font-medium text-label-2">Tu dinero</p>
              <Money
                cents={current.total}
                className="block text-[28px] font-bold tracking-[-0.02em]"
              />
              {series.length > 1 ? (
                <>
                  <p className="mb-4 text-[13px] text-label-2">
                    <Money
                      cents={current.total - first.total}
                      sign
                      tone
                      className="font-semibold"
                    />{' '}
                    desde {formatMonth(first.key).toLowerCase()}
                  </p>
                  <BalanceChart data={series} />
                </>
              ) : (
                <p className="mt-2 text-[14px] text-label-2">
                  La evolución aparecerá cuando lleves más de un mes registrando movimientos.
                </p>
              )}
            </Card>

            <Card>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[15px] font-medium text-label-2">Ingresos y gastos</p>
                  <p className="text-[13px] text-label-2">Sin contar el saldo inicial</p>
                </div>
                <IncomeExpenseLegend />
              </div>
              <IncomeExpenseChart data={series} />
            </Card>
          </div>

          <Card>
            <p className="mb-4 text-[15px] font-medium text-label-2">Gastos por categoría</p>
            <CategoryBreakdown
              month={selectedMonth}
              totals={byCategory}
              canPrev={selectedIndex > 0}
              canNext={selectedIndex < months.length - 1}
              onPrev={() => {
                setMonthIndex(selectedIndex - 1)
              }}
              onNext={() => {
                setMonthIndex(selectedIndex + 1)
              }}
            />
          </Card>

          <details className="group rounded-[22px] bg-surface p-5 shadow-card">
            <summary className="cursor-pointer text-[15px] font-medium text-accent">
              Ver los datos en tabla
            </summary>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-[14px]">
                <thead className="text-left text-[13px] text-label-2">
                  <tr>
                    <th className="py-2 font-medium">Mes</th>
                    <th className="py-2 text-right font-medium">Ingresos</th>
                    <th className="py-2 text-right font-medium">Gastos</th>
                    <th className="py-2 text-right font-medium">Balance</th>
                    <th className="py-2 text-right font-medium">Tu dinero</th>
                  </tr>
                </thead>
                <tbody>
                  {[...series].reverse().map((p) => (
                    <tr key={p.key} className="border-t border-separator">
                      <td className="py-2">{formatMonth(p.key)}</td>
                      <td className="py-2 text-right">
                        <Money cents={p.income} />
                      </td>
                      <td className="py-2 text-right">
                        <Money cents={p.expense} />
                      </td>
                      <td className="py-2 text-right">
                        <Money cents={p.net} sign tone />
                      </td>
                      <td className="py-2 text-right">
                        <Money cents={p.total} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}
    </>
  )
}
