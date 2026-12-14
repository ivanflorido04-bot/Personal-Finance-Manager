import { type Transaction } from './types'

export function getTotals(transactions: readonly Transaction[]) {
  return transactions.reduce(
    (acc, t) => {
      acc[t.type] += t.amount
      acc.balance += t.type === 'income' ? t.amount : -t.amount
      return acc
    },
    { income: 0, expense: 0, balance: 0 },
  )
}
