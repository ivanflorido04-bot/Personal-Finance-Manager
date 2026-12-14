// API pública del módulo: el resto de la app importa solo desde aquí.
export { TransactionList } from './components/TransactionList'
export { useTransactions } from './hooks/useTransactions'
export type { Transaction, TransactionType } from './types'
export { getTotals } from './utils'
