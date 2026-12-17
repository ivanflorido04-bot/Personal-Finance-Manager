import { ChartColumn, ChevronDown, ChevronLeft } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { PageHeader } from '@/components/layout'
import {
  Card,
  EmptyState,
  Money,
  SegmentedControl,
  Stagger,
  StaggerItem,
  StatTile,
} from '@/components/ui'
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
    <Stagger>
      <StaggerItem>
        <Link
          to="/"
          className="mb-3 -ml-1 inline-flex items-center text-[17px] text-accent transition-opacity hover:opacity-70"
        >
          <ChevronLeft className="size-5" strokeWidth={2.5} /> Inicio
        </Link>
        <PageHeader
          title="Estadísticas"
          actions={
            hasActivity && current && first ? (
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
                className="w-44 md:w-56"
              />
            ) : undefined
          }
        />
      </StaggerItem>

      {!hasActivity || !current || !first ? (
        <StaggerItem>
          <Card>
            <EmptyState
              icon={ChartColumn}
              color="indigo"
              title="Aún no hay datos"
              description="Las estadísticas se construyen con tus movimientos reales. Registra ingresos y gastos y vuelve en unos días."
            />
          </Card>
        </StaggerItem>
      ) : (
        <div className="space-y-4 md:space-y-6">
          <StaggerItem className="grid grid-cols-3 gap-3 md:gap-4">
            <StatTile
              label="Ingresos del mes"
              cents={current.income}
              valueClassName="text-[17px] md:text-[24px]"
            />
            <StatTile
              label="Gastos del mes"
              cents={current.expense}
              valueClassName="text-[17px] md:text-[24px]"
            />
            <StatTile
              label="Ahorro del mes"
              valueClassName="text-[17px] tabular md:text-[24px]"
              value={
                current.savingsRate === null
                  ? '—'
                  : formatPercent(Math.max(-1, current.savingsRate))
              }
            />
          </StaggerItem>

          <StaggerItem className="grid grid-cols-[minmax(0,1fr)] gap-4 md:gap-6 lg:grid-cols-2">
            <Card className="p-5 md:p-6">
              <p className="text-[14px] font-medium text-label-2">Tu dinero</p>
              <Money
                cents={current.total}
                animate
                className="mt-1 block text-[30px] leading-tight font-semibold tracking-[-0.035em]"
              />
              {series.length > 1 ? (
                <>
                  <p className="mt-1 mb-5 text-footnote text-label-2">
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

            <Card className="p-5 md:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[14px] font-medium text-label-2">Ingresos y gastos</p>
                  <p className="mt-0.5 text-footnote text-label-3">Sin contar el saldo inicial</p>
                </div>
                <IncomeExpenseLegend />
              </div>
              <IncomeExpenseChart data={series} />
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="p-5 md:p-6">
              <p className="mb-4 text-[14px] font-medium text-label-2">Gastos por categoría</p>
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
          </StaggerItem>

          <StaggerItem>
            <details className="group rounded-[24px] bg-surface shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-[24px] px-5 py-4 text-[14px] font-medium text-label-2 transition-colors hover:text-label md:px-6 [&::-webkit-details-marker]:hidden">
                Ver los datos en tabla
                <ChevronDown
                  className="size-4 transition-transform duration-300 ease-ios group-open:rotate-180"
                  strokeWidth={2.25}
                />
              </summary>
              <div className="animate-[fade-up_320ms_var(--ease-out-soft)] overflow-x-auto px-5 pb-4 md:px-6">
                <table className="w-full text-[14px]">
                  <thead className="text-left text-footnote text-label-2">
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
          </StaggerItem>
        </div>
      )}
    </Stagger>
  )
}
