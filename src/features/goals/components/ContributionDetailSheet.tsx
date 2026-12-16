import { useState } from 'react'

import { Button, ConfirmSheet, ListGroup, ListRow, Money, Sheet, toast } from '@/components/ui'
import { formatDayHeading } from '@/lib/dates'
import { useFinanceStore } from '@/store'
import { type Contribution } from '@/types/models'

interface ContributionDetailSheetProps {
  contribution: Contribution | null
  onOpenChange: (open: boolean) => void
}

export function ContributionDetailSheet({
  contribution,
  onOpenChange,
}: ContributionDetailSheetProps) {
  const goal = useFinanceStore((s) => s.goals.find((g) => g.id === contribution?.goalId))
  const deleteContribution = useFinanceStore((s) => s.deleteContribution)
  const [confirm, setConfirm] = useState(false)
  const deposit = (contribution?.amount ?? 0) > 0

  return (
    <Sheet
      open={contribution !== null}
      onOpenChange={onOpenChange}
      title={deposit ? 'Dinero apartado' : 'Dinero retirado'}
    >
      {contribution && (
        <div className="space-y-5">
          <ListGroup>
            <ListRow
              title="Objetivo"
              trailing={<span className="text-label-2">{goal?.name ?? '—'}</span>}
            />
            <ListRow
              title="Importe"
              trailing={<Money cents={Math.abs(contribution.amount)} className="font-semibold" />}
            />
            <ListRow
              title="Fecha"
              trailing={<span className="text-label-2">{formatDayHeading(contribution.date)}</span>}
            />
          </ListGroup>
          <p className="px-1 text-[13px] text-label-2">
            {deposit
              ? 'Al eliminarla, este dinero vuelve a tu disponible.'
              : 'Al eliminarla, este dinero vuelve al objetivo.'}
          </p>
          <Button
            variant="destructive-tinted"
            size="lg"
            fullWidth
            onClick={() => {
              setConfirm(true)
            }}
          >
            Eliminar
          </Button>
          <ConfirmSheet
            open={confirm}
            onOpenChange={setConfirm}
            title="¿Eliminar este registro?"
            description="Esta acción no se puede deshacer."
            confirmLabel="Eliminar"
            onConfirm={() => {
              deleteContribution(contribution.id)
              toast('Registro eliminado')
              onOpenChange(false)
            }}
          />
        </div>
      )}
    </Sheet>
  )
}
