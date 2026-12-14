import { useMemo } from 'react'

import { getMovements } from '@/lib/finance'
import { useFinanceStore } from '@/store'

/** Movimientos (ingresos, gastos y aportaciones) ordenados del más reciente al más antiguo. */
export function useMovements() {
  const transactions = useFinanceStore((s) => s.transactions)
  const contributions = useFinanceStore((s) => s.contributions)
  return useMemo(() => getMovements({ transactions, contributions }), [transactions, contributions])
}

export function useGoalsById() {
  const goals = useFinanceStore((s) => s.goals)
  return useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals])
}
