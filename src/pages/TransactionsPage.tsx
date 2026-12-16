import { ArrowLeftRight, Plus, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  EmptyState,
  SegmentedControl,
  Select,
  Stagger,
  StaggerItem,
  StatTile,
} from '@/components/ui'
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
    <Stagger>
      <StaggerItem>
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
      </StaggerItem>

      {movements.length === 0 ? (
        <StaggerItem>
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
        </StaggerItem>
      ) : (
        <div className="space-y-7">
          <StaggerItem className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SegmentedControl
              label="Filtrar por tipo"
              value={filter}
              onChange={setFilter}
              options={filters}
              className="sm:w-96"
            />
            <Select
              size="sm"
              aria-label="Filtrar por mes"
              value={month}
              onChange={(e) => {
                setMonth(e.target.value)
              }}
              options={[
                { value: 'all', label: 'Todos los meses' },
                ...months.map((m) => ({ value: m, label: formatMonth(m) })),
              ]}
              className="w-full sm:w-auto"
            />
          </StaggerItem>

          {summary && (
            <div className="grid animate-[fade-up_360ms_var(--ease-out-soft)] grid-cols-3 gap-3">
              <StatTile
                label="Ingresos"
                cents={summary.income}
                valueClassName="text-[16px] text-income md:text-[20px]"
              />
              <StatTile
                label="Gastos"
                cents={summary.expense}
                valueClassName="text-[16px] md:text-[20px]"
              />
              <StatTile
                label="Balance"
                cents={summary.net}
                valueClassName="text-[16px] md:text-[20px]"
              />
            </div>
          )}

          <StaggerItem>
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
              <TransactionList
                key={`${filter}-${month}`}
                movements={visible}
                goals={goals}
                onSelect={openMovement}
              />
            )}
          </StaggerItem>
        </div>
      )}

      {sheets}
    </Stagger>
  )
}
