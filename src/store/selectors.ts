import { useMemo } from 'react'

import { getBalances, getFreeToSpend, getSavedByGoal } from '@/lib/finance'
import { getPortfolio } from '@/lib/portfolio'

import { useFinanceStore } from './useFinanceStore'

export function useBalances() {
  const transactions = useFinanceStore((s) => s.transactions)
  const contributions = useFinanceStore((s) => s.contributions)
  const operations = useFinanceStore((s) => s.operations)
  return useMemo(
    () => getBalances({ transactions, contributions, operations }),
    [transactions, contributions, operations],
  )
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
  const recurring = useFinanceStore((s) => s.recurring)
  const operations = useFinanceStore((s) => s.operations)
  return useMemo(
    () => getFreeToSpend({ transactions, contributions, goals, planned, recurring, operations }),
    [transactions, contributions, goals, planned, recurring, operations],
  )
}

export function usePortfolio() {
  const investments = useFinanceStore((s) => s.investments)
  const operations = useFinanceStore((s) => s.operations)
  const prices = useFinanceStore((s) => s.prices)
  return useMemo(
    () => getPortfolio(investments, operations, undefined, prices),
    [investments, operations, prices],
  )
}
