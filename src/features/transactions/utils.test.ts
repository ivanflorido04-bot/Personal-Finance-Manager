import { type Transaction } from './types'
import { getTotals } from './utils'

const base = { description: '', category: '', date: '2026-01-01' }

describe('getTotals', () => {
  it('calcula ingresos, gastos y balance', () => {
    const transactions: Transaction[] = [
      { ...base, id: '1', amount: 1000, type: 'income' },
      { ...base, id: '2', amount: 300, type: 'expense' },
    ]

    expect(getTotals(transactions)).toEqual({ income: 1000, expense: 300, balance: 700 })
  })

  it('devuelve ceros con una lista vacía', () => {
    expect(getTotals([])).toEqual({ income: 0, expense: 0, balance: 0 })
  })
})
