import { cn } from '@/lib/cn'
import { formatCurrency, formatDate } from '@/lib/format'

import { type Transaction } from '../types'

interface TransactionListProps {
  transactions: readonly Transaction[]
}

export function TransactionList({ transactions }: TransactionListProps) {
  if (transactions.length === 0) {
    return <p className="text-sm text-slate-500">Todavía no hay movimientos.</p>
  }

  return (
    <ul className="divide-y divide-slate-100">
      {transactions.map((t) => (
        <li key={t.id} className="flex items-center justify-between py-3">
          <div>
            <p className="font-medium">{t.description}</p>
            <p className="text-xs text-slate-500">
              {t.category} · {formatDate(t.date)}
            </p>
          </div>
          <span
            className={cn(
              'font-semibold tabular-nums',
              t.type === 'income' ? 'text-income' : 'text-expense',
            )}
          >
            {t.type === 'income' ? '+' : '−'}
            {formatCurrency(t.amount)}
          </span>
        </li>
      ))}
    </ul>
  )
}
