import { type Transaction } from '@/features/transactions/types'

// Datos de ejemplo. Sustituir por la fuente real (API, Supabase, localStorage…).
const mockTransactions: Transaction[] = [
  {
    id: '1',
    description: 'Nómina',
    amount: 2100,
    type: 'income',
    category: 'Salario',
    date: '2026-12-01',
  },
  {
    id: '2',
    description: 'Alquiler',
    amount: 750,
    type: 'expense',
    category: 'Vivienda',
    date: '2026-12-02',
  },
  {
    id: '3',
    description: 'Supermercado',
    amount: 86.4,
    type: 'expense',
    category: 'Alimentación',
    date: '2026-12-05',
  },
]

export function getTransactions(): Promise<Transaction[]> {
  return Promise.resolve(mockTransactions)
}
