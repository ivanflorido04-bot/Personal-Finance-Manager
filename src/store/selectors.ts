import { useMemo } from 'react'

import { getBalances, getFreeToSpend, getSavedByGoal } from '@/lib/finance'

import { useFinanceStore } from './useFinanceStore'

export function useBalances() {
  const transactions = useFinanceStore((s) => s.transactions)
  const contributions = useFinanceStore((s) => s.contributions)
  return useMemo(() => getBalances({ transactions, contributions }), [transactions, contributions])
}

export function useSavedByGoal() {
  const contributions = useFinanceStore((s) => s.contributions)
  return useMemo(() => getSavedByGoal(contributions), [contributions])
}

export function useFreeToSpend() {
  const transactions = useFinanceStore((s) => s.transactions)
  const contributions = useFinanceStore((s) => s.contributions)
  const goals = useFinanceStore((s) => s.goals)
  const planned = useFinanceStore((s) => s.planned)
  return useMemo(
    () => getFreeToSpend({ transactions, contributions, goals, planned }),
    [transactions, contributions, goals, planned],
  )
}
