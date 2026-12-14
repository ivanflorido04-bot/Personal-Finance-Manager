import { CalendarClock, Check, Pencil, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import { Button, Card, EmptyState, ListGroup, Money, SectionHeader, Sheet } from '@/components/ui'
import {
  CompletePlannedSheet,
  PlannedRow,
  PlannedSheet,
  usePendingPlanned,
} from '@/features/planned'
import { useGoalsById } from '@/features/transactions'
import { getAffordability, sumBy } from '@/lib/finance'
import { useBalances, useFinanceStore, useFreeToSpend, useSavedByGoal } from '@/store'
import { type PlannedPurchase } from '@/types/models'

export function PlannedPage() {
  const planned = useFinanceStore((s) => s.planned)
  const pending = usePendingPlanned()
  const goals = useGoalsById()
  const savedByGoal = useSavedByGoal()
  const { available } = useBalances()
  const { reserved } = useFreeToSpend()
  const [params, setParams] = useSearchParams()

  const [editor, setEditor] = useState<{ open: boolean; purchase: PlannedPurchase | null }>({
    open: params.get('nuevo') === '1',
    purchase: null,
  })
  const [actions, setActions] = useState<PlannedPurchase | null>(null)
  const [completing, setCompleting] = useState<PlannedPurchase | null>(null)

  const done = useMemo(
    () =>
      planned
        .filter((p) => p.status === 'done')
        .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')),
    [planned],
  )
  const withDate = pending.filter((p) => p.date)
  const withoutDate = pending.filter((p) => !p.date)
  const totalPending = sumBy(pending, (p) => p.amount)

  const openEditor = (purchase: PlannedPurchase | null) => {
    setEditor({ open: true, purchase })
  }
  const setEditorOpen = (open: boolean) => {
    setEditor((s) => ({ ...s, open }))
    if (!open && params.has('nuevo')) setParams({}, { replace: true })
  }

  const renderRows = (items: PlannedPurchase[]) => (
    <ListGroup>
      {items.map((p) => (
        <PlannedRow
          key={p.id}
          purchase={p}
          affordability={getAffordability(p, available, savedByGoal)}
          goalName={p.goalId ? goals.get(p.goalId)?.name : undefined}
          onSelect={() => {
            if (p.status === 'done') openEditor(p)
            else setActions(p)
          }}
        />
      ))}
    </ListGroup>
  )

  return (
    <>
      <PageHeader
        title="Planes"
        actions={
          <Button
            size="icon"
            aria-label="Planificar compra"
            onClick={() => {
              openEditor(null)
            }}
          >
            <Plus strokeWidth={2.5} />
          </Button>
        }
      />

      {planned.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarClock}
            color="orange"
            title="Piensa antes de comprar"
            description="Apunta lo que quieres o necesitas comprar. Verás si te lo puedes permitir y cuánto te falta."
            action={
              <Button
                onClick={() => {
                  openEditor(null)
                }}
              >
                <Plus /> Planificar compra
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-8">
          {pending.length > 0 && (
            <div className="grid grid-cols-2 gap-3 md:gap-4">
              <Card className="p-4 md:p-5">
                <p className="text-[13px] font-medium text-label-2">Pendiente</p>
                <Money
                  cents={totalPending}
                  className="mt-1 block text-[22px] font-semibold md:text-[26px]"
                />
                <p className="mt-1 text-[13px] text-label-2">
                  {pending.length} {pending.length === 1 ? 'compra' : 'compras'}
                </p>
              </Card>
              <Card className="p-4 md:p-5">
                <p className="text-[13px] font-medium text-label-2">Próximos 30 días</p>
                <Money
                  cents={reserved}
                  className="mt-1 block text-[22px] font-semibold md:text-[26px]"
                />
                <p className="mt-1 text-[13px] text-label-2">Reservado del disponible</p>
              </Card>
            </div>
          )}

          {withDate.length > 0 && (
            <section>
              <SectionHeader title="Con fecha" />
              {renderRows(withDate)}
            </section>
          )}
          {withoutDate.length > 0 && (
            <section>
              <SectionHeader title="Algún día" />
              {renderRows(withoutDate)}
            </section>
          )}
          {done.length > 0 && (
            <section>
              <SectionHeader title="Comprado" />
              {renderRows(done.slice(0, 10))}
            </section>
          )}
        </div>
      )}

      <PlannedSheet open={editor.open} onOpenChange={setEditorOpen} purchase={editor.purchase} />

      <Sheet
        open={actions !== null}
        onOpenChange={(open) => {
          if (!open) setActions(null)
        }}
        title={actions?.name ?? ''}
      >
        <div className="flex flex-col gap-2 pt-1">
          <Button
            size="lg"
            fullWidth
            onClick={() => {
              setCompleting(actions)
              setActions(null)
            }}
          >
            <Check /> Ya lo he comprado
          </Button>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={() => {
              openEditor(actions)
              setActions(null)
            }}
          >
            <Pencil /> Editar
          </Button>
        </div>
      </Sheet>

      <CompletePlannedSheet
        purchase={completing}
        onOpenChange={(open) => {
          if (!open) setCompleting(null)
        }}
      />
    </>
  )
}
