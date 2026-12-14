// API pública del módulo: el resto de la app importa solo desde aquí.
export { categoriesFor, getCategory, INITIAL_BALANCE_CATEGORY } from './categories'
export { CategoryPicker } from './components/CategoryPicker'
export { MovementRow } from './components/MovementRow'
export { TransactionList } from './components/TransactionList'
export { TransactionSheet } from './components/TransactionSheet'
export { useMovementSheets } from './hooks/useMovementSheets'
export { useGoalsById, useMovements } from './hooks/useTransactions'
export type { Transaction, TransactionType } from './types'
