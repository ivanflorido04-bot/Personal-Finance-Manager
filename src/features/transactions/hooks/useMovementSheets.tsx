import { useState } from 'react'

import { ContributionDetailSheet } from '@/features/goals/components/ContributionDetailSheet'
import { type Movement } from '@/lib/finance'
import { type Contribution, type Transaction, type TransactionType } from '@/types/models'

import { TransactionSheet } from '../components/TransactionSheet'

/**
 * Gestiona las hojas para crear/editar movimientos y ver aportaciones.
 * Devuelve las acciones y el JSX de las hojas para colocarlo en la página.
 */
export function useMovementSheets() {
  const [transactionSheet, setTransactionSheet] = useState<{
    open: boolean
    transaction: Transaction | null
    type: TransactionType
  }>({ open: false, transaction: null, type: 'expense' })
  const [contribution, setContribution] = useState<Contribution | null>(null)

  const openNew = (type: TransactionType = 'expense') => {
    setTransactionSheet({ open: true, transaction: null, type })
  }

  const openMovement = (movement: Movement) => {
    if (movement.kind === 'transaction') {
      setTransactionSheet({ open: true, transaction: movement.item, type: movement.item.type })
    } else {
      setContribution(movement.item)
    }
  }

  const sheets = (
    <>
      <TransactionSheet
        open={transactionSheet.open}
        onOpenChange={(open) => {
          setTransactionSheet((s) => ({ ...s, open }))
        }}
        transaction={transactionSheet.transaction}
        defaultType={transactionSheet.type}
      />
      <ContributionDetailSheet
        contribution={contribution}
        onOpenChange={(open) => {
          if (!open) setContribution(null)
        }}
      />
    </>
  )

  return { openNew, openMovement, sheets }
}
