import { Card, CardTitle } from '@/components/ui'
import { getTotals, useTransactions } from '@/features/transactions'
import { formatCurrency } from '@/lib/format'

export function DashboardPage() {
  const { transactions, isLoading } = useTransactions()
  const totals = getTotals(transactions)

  const stats = [
    { label: 'Balance', value: totals.balance, className: 'text-slate-900' },
    { label: 'Ingresos', value: totals.income, className: 'text-income' },
    { label: 'Gastos', value: totals.expense, className: 'text-expense' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Resumen</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardTitle>{stat.label}</CardTitle>
            <p className={`mt-2 text-2xl font-semibold tabular-nums ${stat.className}`}>
              {isLoading ? '…' : formatCurrency(stat.value)}
            </p>
          </Card>
        ))}
      </div>
    </div>
  )
}
