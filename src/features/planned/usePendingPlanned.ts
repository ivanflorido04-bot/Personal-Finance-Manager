import { useMemo } from 'react'

import { useFinanceStore } from '@/store'

/** Compras pendientes: primero las que tienen fecha (más cercana primero), luego las demás. */
export function usePendingPlanned() {
  const planned = useFinanceStore((s) => s.planned)
  return useMemo(
    () =>
      planned
        .filter((p) => p.status === 'pending')
        .sort((a, b) => {
          if (a.date && b.date) return a.date.localeCompare(b.date)
          if (a.date) return -1
          if (b.date) return 1
          return a.createdAt.localeCompare(b.createdAt)
        }),
    [planned],
  )
}
