import { Button, Card } from '@/components/ui'
import { TransactionList, useTransactions } from '@/features/transactions'

export function TransactionsPage() {
  const { transactions, isLoading, error } = useTransactions()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Movimientos</h1>
        <Button>Nuevo movimiento</Button>
      </div>
      <Card>
        {error ? (
          <p role="alert" className="text-sm text-expense">
            {error.message}
          </p>
        ) : isLoading ? (
          <p className="text-sm text-slate-500">Cargando…</p>
        ) : (
          <TransactionList transactions={transactions} />
        )}
      </Card>
    </div>
  )
}
