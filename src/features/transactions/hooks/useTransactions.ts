import { useEffect, useState } from 'react'

import { getTransactions } from '@/services/transactions'

import { type Transaction } from '../types'

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    let ignore = false

    getTransactions()
      .then((data) => {
        if (!ignore) setTransactions(data)
      })
      .catch((err: unknown) => {
        if (!ignore) setError(err instanceof Error ? err : new Error(String(err)))
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  return { transactions, isLoading, error }
}
