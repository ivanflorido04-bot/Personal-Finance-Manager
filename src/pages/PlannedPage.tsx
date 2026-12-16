import { CalendarClock, Check, Pencil, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  SegmentedControl,
  EmptyState,
  ListGroup,
  SectionHeader,
  Sheet,
  Stagger,
  StaggerItem,
  StatTile,
} from '@/components/ui'
import {
  CompletePlannedSheet,
  PlannedRow,
  PlannedSheet,
  usePendingPlanned,
} from '@/features/planned'
import { RecurringOverview, RecurringSheet } from '@/features/recurring'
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
  const view = params.get('vista') === 'recurrentes' ? 'recurring' : 'purchases'
  const [creatingRecurring, setCreatingRecurring] = useState(
    view === 'recurring' && params.get('nuevo') === '1',
  )

  const [editor, setEditor] = useState<{ open: boolean; purchase: PlannedPurchase | null }>({
    open: view === 'purchases' && params.get('nuevo') === '1',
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
  const setRecurringOpen = (open: boolean) => {
    setCreatingRecurring(open)
    if (!open && params.has('nuevo')) setParams({ vista: 'recurrentes' }, { replace: true })
  }
  const setView = (next: 'purchases' | 'recurring') => {
    setParams(next === 'recurring' ? { vista: 'recurrentes' } : {}, { replace: true })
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
    <Stagger>
      <StaggerItem>
        <PageHeader
          title="Planes"
          actions={
            <Button
              size="icon"
              aria-label={view === 'recurring' ? 'Añadir gasto recurrente' : 'Planificar compra'}
              onClick={() => {
                if (view === 'recurring') setRecurringOpen(true)
                else openEditor(null)
              }}
            >
              <Plus strokeWidth={2.5} />
            </Button>
          }
        />
      </StaggerItem>

      <StaggerItem className="mb-8">
        <SegmentedControl<'purchases' | 'recurring'>
          label="Tipo de plan"
          value={view}
          onChange={setView}
          options={[
            { value: 'purchases', label: 'Compras' },
            { value: 'recurring', label: 'Recurrentes' },
          ]}
          className="md:max-w-sm"
        />
      </StaggerItem>

      {view === 'recurring' ? (
        <RecurringOverview
          onCreate={() => {
            setRecurringOpen(true)
          }}
        />
      ) : planned.length === 0 ? (
        <StaggerItem>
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
        </StaggerItem>
      ) : (
        <div className="space-y-10">
          {pending.length > 0 && (
            <StaggerItem className="grid grid-cols-2 gap-3 md:gap-4">
              <StatTile
                label="Pendiente"
                cents={totalPending}
                meta={`${pending.length} ${pending.length === 1 ? 'compra' : 'compras'}`}
              />
              <StatTile label="Próximos 30 días" cents={reserved} meta="Reservado del disponible" />
            </StaggerItem>
          )}

          {withDate.length > 0 && (
            <StaggerItem as="section">
              <SectionHeader title="Con fecha" />
              {renderRows(withDate)}
            </StaggerItem>
          )}
          {withoutDate.length > 0 && (
            <StaggerItem as="section">
              <SectionHeader title="Algún día" />
              {renderRows(withoutDate)}
            </StaggerItem>
          )}
          {done.length > 0 && (
            <StaggerItem as="section">
              <SectionHeader title="Comprado" />
              {renderRows(done.slice(0, 10))}
            </StaggerItem>
          )}
        </div>
      )}

      <RecurringSheet open={creatingRecurring} onOpenChange={setRecurringOpen} />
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
    </Stagger>
  )
}
