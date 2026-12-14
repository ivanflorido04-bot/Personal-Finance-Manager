import { ArrowLeftRight, Plus, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageHeader } from '@/components/layout'
import { Button, Card, EmptyState, Money, SegmentedControl } from '@/components/ui'
import {
  TransactionList,
  useGoalsById,
  useMovements,
  useMovementSheets,
} from '@/features/transactions'
import { formatMonth, monthKey } from '@/lib/dates'
import { getMonthSummary } from '@/lib/finance'
import { useFinanceStore } from '@/store'

type Filter = 'all' | 'income' | 'expense' | 'savings'

const filters = [
  { value: 'all', label: 'Todo' },
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'savings', label: 'Ahorro' },
] as const

export function TransactionsPage() {
  const movements = useMovements()
  const goals = useGoalsById()
  const transactions = useFinanceStore((s) => s.transactions)
  const { openNew, openMovement, sheets } = useMovementSheets()
  const [filter, setFilter] = useState<Filter>('all')
  const [month, setMonth] = useState<string>('all')

  const months = useMemo(() => [...new Set(movements.map((m) => monthKey(m.date)))], [movements])

  const visible = useMemo(
    () =>
      movements.filter((m) => {
        if (month !== 'all' && monthKey(m.date) !== month) return false
        if (filter === 'savings') return m.kind === 'contribution'
        if (filter === 'income' || filter === 'expense')
          return m.kind === 'transaction' && m.item.type === filter
        return true
      }),
    [movements, filter, month],
  )

  const summary = month === 'all' ? null : getMonthSummary(transactions, month)

  return (
    <>
      <PageHeader
        title="Movimientos"
        actions={
          <Button
            size="icon"
            aria-label="Nuevo movimiento"
            onClick={() => {
              openNew()
            }}
          >
            <Plus strokeWidth={2.5} />
          </Button>
        }
      />

      {movements.length === 0 ? (
        <Card>
          <EmptyState
            icon={ArrowLeftRight}
            title="Sin movimientos todavía"
            description="Cada ingreso, gasto o dinero que apartes para un objetivo aparecerá aquí."
            action={
              <Button
                onClick={() => {
                  openNew()
                }}
              >
                <Plus /> Añadir movimiento
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SegmentedControl
              label="Filtrar por tipo"
              value={filter}
              onChange={setFilter}
              options={filters}
              className="sm:w-96"
            />
            <select
              aria-label="Filtrar por mes"
              value={month}
              onChange={(e) => {
                setMonth(e.target.value)
              }}
              className="h-9 cursor-pointer rounded-[10px] bg-fill px-3 text-[13px] font-semibold text-label outline-none focus-visible:outline-2 focus-visible:outline-accent"
            >
              <option value="all">Todos los meses</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {formatMonth(m)}
                </option>
              ))}
            </select>
          </div>

          {summary && (
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Ingresos', value: summary.income, className: 'text-income' },
                { label: 'Gastos', value: summary.expense, className: '' },
                { label: 'Balance', value: summary.net, className: '' },
              ].map((item) => (
                <Card key={item.label} className="p-4">
                  <p className="text-[13px] text-label-2">{item.label}</p>
                  <Money
                    cents={item.value}
                    className={`mt-0.5 block text-[17px] font-semibold ${item.className}`}
                  />
                </Card>
              ))}
            </div>
          )}

          {visible.length === 0 ? (
            <Card>
              <EmptyState
                compact
                icon={SearchX}
                color="gray"
                title="Nada por aquí"
                description="No hay movimientos con estos filtros."
              />
            </Card>
          ) : (
            <TransactionList movements={visible} goals={goals} onSelect={openMovement} />
          )}
        </div>
      )}

      {sheets}
    </>
  )
}
