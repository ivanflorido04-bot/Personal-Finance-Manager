import { CalendarDays, ChevronLeft, Pause, Pencil, Play, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  ConfirmSheet,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  Money,
  SectionHeader,
  Stagger,
  StaggerItem,
  StatTile,
  Switch,
  toast,
} from '@/components/ui'
import { RecurringSheet } from '@/features/recurring'
import { getCategory } from '@/features/transactions'
import {
  formatDayHeading,
  formatMonth,
  formatShortDate,
  monthKey,
  today as getToday,
} from '@/lib/dates'
import { sumBy } from '@/lib/finance'
import { daysFrom, nextCharge, periodSuffix, ruleSentence, yearlyTotal } from '@/lib/recurring'
import { useFinanceStore } from '@/store'

import { NotFoundPage } from './NotFoundPage'

const frequencyLabel = { weekly: 'Cada semana', monthly: 'Cada mes', yearly: 'Cada año' } as const
const reminderLabel = { 0: 'No', 1: '1 día antes', 3: '3 días antes' } as const

function nextLabel(date: string, today: string) {
  const days = daysFrom(today, date)
  if (days === 0) return 'hoy'
  if (days === 1) return `mañana, ${formatShortDate(date)}`
  return `${formatShortDate(date)} · en ${days} días`
}

export function RecurringDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const recurring = useFinanceStore((s) => s.recurring.find((r) => r.id === id))
  const transactions = useFinanceStore((s) => s.transactions)
  const updateRecurring = useFinanceStore((s) => s.updateRecurring)
  const pauseRecurring = useFinanceStore((s) => s.pauseRecurring)
  const resumeRecurring = useFinanceStore((s) => s.resumeRecurring)
  const deleteRecurring = useFinanceStore((s) => s.deleteRecurring)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const today = getToday()

  const history = useMemo(
    () =>
      transactions.filter((t) => t.recurringId === id).sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, id],
  )

  if (!recurring) return <NotFoundPage />

  const category = getCategory(recurring.categoryId)
  const next = nextCharge(recurring, today)
  const paid = sumBy(history, (t) => t.amount)
  const firstPaid = history.at(-1)

  const setAutoAdd = (autoAdd: boolean) => {
    const { id: _id, createdAt: _c, pausedAt: _p, lastProcessed: _l, ...input } = recurring
    updateRecurring(recurring.id, { ...input, autoAdd })
  }

  return (
    <Stagger>
      <StaggerItem>
        <Link
          to="/planes?vista=recurrentes"
          className="mb-3 -ml-1 inline-flex items-center text-[17px] text-accent transition-opacity hover:opacity-70"
        >
          <ChevronLeft className="size-5" strokeWidth={2.5} /> Recurrentes
        </Link>
        <PageHeader
          title={recurring.name}
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setEditing(true)
              }}
            >
              <Pencil /> Editar
            </Button>
          }
        />
      </StaggerItem>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-2">
        <div className="space-y-4">
          <StaggerItem>
            <Card className="flex flex-col items-center px-6 py-8 text-center">
              <IconTile
                icon={category.icon}
                color={recurring.pausedAt ? 'gray' : category.color}
                size="lg"
                className="size-[72px] rounded-[22px] [&_svg]:size-8"
              />
              <p className="mt-5 text-[38px] leading-none font-semibold tracking-[-0.045em]">
                <Money cents={recurring.amount} />
                <span className="text-[17px] font-medium tracking-normal text-label-2">
                  {' '}
                  {periodSuffix[recurring.frequency]}
                </span>
              </p>
              <p className="mt-2 text-[14px] text-label-2">
                {category.name} · se cobra {ruleSentence(recurring)}
              </p>
              <p
                className={
                  next
                    ? 'mt-5 inline-flex items-center gap-2 rounded-full bg-orange/10 px-3.5 py-2 text-[13.5px] font-semibold text-orange'
                    : 'mt-5 inline-flex items-center gap-2 rounded-full bg-fill px-3.5 py-2 text-[13.5px] font-semibold text-label-2'
                }
              >
                {next ? <CalendarDays className="size-4" /> : <Pause className="size-4" />}
                {next ? `Próximo cobro: ${nextLabel(next, today)}` : 'En pausa'}
              </p>
            </Card>
          </StaggerItem>

          <StaggerItem className="grid grid-cols-2 gap-3">
            <StatTile label="Al año" cents={yearlyTotal(recurring)} />
            <StatTile
              label={
                firstPaid
                  ? `Pagado desde ${formatMonth(monthKey(firstPaid.date), 'short').toLowerCase()}`
                  : 'Pagado'
              }
              cents={paid}
              meta={`${history.length} ${history.length === 1 ? 'cobro' : 'cobros'}`}
            />
          </StaggerItem>
        </div>

        <div className="space-y-10">
          <StaggerItem as="section">
            <SectionHeader title="Ajustes" />
            <ListGroup>
              <ListRow
                title="Se repite"
                trailing={
                  <span className="text-label-2">{frequencyLabel[recurring.frequency]}</span>
                }
              />
              <ListRow
                title="Avisarme"
                trailing={
                  <span className="text-label-2">{reminderLabel[recurring.reminderDays]}</span>
                }
              />
              <ListRow
                title="Apuntar automáticamente"
                subtitle={recurring.autoAdd ? undefined : 'Te pediremos confirmar cada cobro'}
                trailing={
                  <Switch
                    checked={recurring.autoAdd}
                    onChange={setAutoAdd}
                    label="Apuntar automáticamente"
                  />
                }
              />
            </ListGroup>
          </StaggerItem>

          <StaggerItem as="section">
            <SectionHeader title="Cobros anteriores" />
            {history.length === 0 ? (
              <ListGroup>
                <EmptyState
                  compact
                  icon={CalendarDays}
                  color="gray"
                  title="Aún sin cobros"
                  description="Aquí aparecerá cada cobro cuando se apunte."
                />
              </ListGroup>
            ) : (
              <ListGroup>
                {history.slice(0, 12).map((t) => (
                  <ListRow
                    key={t.id}
                    title={formatDayHeading(t.date)}
                    trailing={<Money cents={-t.amount} className="font-semibold" />}
                  />
                ))}
              </ListGroup>
            )}
          </StaggerItem>

          <StaggerItem>
            <div className="flex gap-2.5">
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                onClick={() => {
                  if (recurring.pausedAt) {
                    resumeRecurring(recurring.id)
                    toast('Gasto reanudado')
                  } else {
                    pauseRecurring(recurring.id)
                    toast('Gasto en pausa')
                  }
                }}
              >
                {recurring.pausedAt ? <Play /> : <Pause />}
                {recurring.pausedAt ? 'Reanudar' : 'Pausar'}
              </Button>
              <Button
                variant="destructive-tinted"
                size="lg"
                fullWidth
                onClick={() => {
                  setConfirmDelete(true)
                }}
              >
                <Trash2 /> Eliminar
              </Button>
            </div>
            <p className="mt-2.5 px-1 text-footnote text-pretty text-label-2">
              Al pausar o eliminar, los cobros ya apuntados se mantienen en Movimientos.
            </p>
          </StaggerItem>
        </div>
      </div>

      <RecurringSheet
        open={editing}
        onOpenChange={setEditing}
        recurring={recurring}
        onDeleted={() => void navigate('/planes?vista=recurrentes')}
      />
      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`¿Eliminar «${recurring.name}»?`}
        description="Dejará de apuntarse. Los cobros ya apuntados se quedan en Movimientos."
        confirmLabel="Eliminar"
        onConfirm={() => {
          deleteRecurring(recurring.id)
          toast('Gasto recurrente eliminado')
          void navigate('/planes?vista=recurrentes')
        }}
      />
    </Stagger>
  )
}
