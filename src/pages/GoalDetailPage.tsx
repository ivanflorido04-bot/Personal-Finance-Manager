import { ArrowDownToLine, ArrowUpFromLine, Check, ChevronLeft, History, Pencil } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  Money,
  ProgressRing,
  SectionHeader,
  Stagger,
  StaggerItem,
} from '@/components/ui'
import {
  ContributionDetailSheet,
  ContributionSheet,
  getGoalIcon,
  GoalIcon,
  GoalSheet,
  type ContributionMode,
} from '@/features/goals'
import { PlannedRow } from '@/features/planned'
import { formatDayHeading, formatShortDate } from '@/lib/dates'
import { getAffordability, getGoalProgress } from '@/lib/finance'
import { formatPercent } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { useBalances, useFinanceStore, useSavedByGoal } from '@/store'
import { type Contribution } from '@/types/models'

import { NotFoundPage } from './NotFoundPage'

export function GoalDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const goal = useFinanceStore((s) => s.goals.find((g) => g.id === id))
  const allContributions = useFinanceStore((s) => s.contributions)
  const allPlanned = useFinanceStore((s) => s.planned)
  const savedByGoal = useSavedByGoal()
  const { available } = useBalances()
  const [mode, setMode] = useState<ContributionMode | null>(null)
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<Contribution | null>(null)

  const history = useMemo(
    () =>
      allContributions
        .filter((c) => c.goalId === id)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [allContributions, id],
  )
  const linked = useMemo(
    () => allPlanned.filter((p) => p.goalId === id && p.status === 'pending'),
    [allPlanned, id],
  )

  if (!goal) return <NotFoundPage />

  const saved = savedByGoal.get(goal.id) ?? 0
  const progress = getGoalProgress(goal, saved)
  const color = `var(--${goal.color})`

  return (
    <Stagger>
      <StaggerItem>
        <Link
          to="/objetivos"
          className="group mb-4 -ml-2 inline-flex h-8 items-center gap-0.5 rounded-full pr-3 pl-1.5 text-[14px] font-medium text-label-2 transition-colors hover:bg-fill-2 hover:text-label"
        >
          <ChevronLeft
            className="size-4 transition-transform duration-200 ease-ios group-hover:-translate-x-0.5"
            strokeWidth={2.5}
          />{' '}
          Objetivos
        </Link>
        <PageHeader
          title={goal.name}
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

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <StaggerItem>
            <Card
              className="flex flex-col items-center p-8 text-center"
              style={{
                background: `radial-gradient(90% 70% at 50% 0%, color-mix(in oklab, ${color} 10%, transparent), transparent 70%), var(--surface)`,
              }}
            >
              {progress.ratio === null ? (
                <IconTile
                  icon={getGoalIcon(goal.icon)}
                  color={goal.color}
                  size="lg"
                  className="size-24 rounded-[28px] [&_svg]:size-11"
                />
              ) : (
                <ProgressRing
                  value={progress.ratio}
                  color={goal.color}
                  size={168}
                  stroke={14}
                  label={`Progreso de ${goal.name}`}
                >
                  <div className="flex flex-col items-center">
                    {progress.completed ? (
                      <Check className="size-10" style={{ color }} strokeWidth={2.5} />
                    ) : (
                      <GoalIcon
                        name={goal.icon}
                        className="size-7"
                        style={{ color }}
                        strokeWidth={2}
                      />
                    )}
                    <span className="mt-1 text-[22px] font-semibold tabular tracking-[-0.03em]">
                      {formatPercent(progress.ratio)}
                    </span>
                  </div>
                </ProgressRing>
              )}
              <Money
                cents={saved}
                animate
                className="mt-6 block text-[36px] leading-none font-semibold tracking-[-0.04em]"
              />
              <p className="mt-2 text-[14px] text-label-2">
                {goal.target === null ? (
                  'ahorrados en esta hucha'
                ) : (
                  <>de {formatMoney(goal.target)}</>
                )}
              </p>

              <div className="mt-6 flex w-full gap-2">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    setMode('deposit')
                  }}
                  disabled={available <= 0}
                >
                  <ArrowDownToLine /> Apartar
                </Button>
                <Button
                  variant="tinted"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    setMode('withdraw')
                  }}
                  disabled={saved <= 0}
                >
                  <ArrowUpFromLine /> Retirar
                </Button>
              </div>
            </Card>
          </StaggerItem>

          {goal.target !== null && (
            <StaggerItem>
              <ListGroup>
                <ListRow
                  title={progress.completed ? 'Conseguido' : 'Te faltan'}
                  trailing={
                    progress.completed ? (
                      <span className="font-semibold text-green">¡Enhorabuena!</span>
                    ) : (
                      <Money cents={progress.remaining} className="font-semibold" />
                    )
                  }
                />
                {goal.deadline && (
                  <ListRow
                    title="Fecha límite"
                    trailing={
                      <span className="text-label-2">{formatShortDate(goal.deadline)}</span>
                    }
                  />
                )}
                {progress.monthlyNeeded !== null && (
                  <ListRow
                    title="Para llegar a tiempo"
                    subtitle={
                      progress.monthsLeft === 0
                        ? 'La fecha límite es este mes'
                        : `${progress.monthsLeft} ${progress.monthsLeft === 1 ? 'mes' : 'meses'} restantes`
                    }
                    trailing={
                      <span className="font-semibold">
                        {formatMoney(progress.monthlyNeeded)}
                        <span className="font-normal text-label-2">/mes</span>
                      </span>
                    }
                  />
                )}
              </ListGroup>
            </StaggerItem>
          )}
        </div>

        <div className="space-y-10">
          {linked.length > 0 && (
            <StaggerItem as="section">
              <SectionHeader title="Compras vinculadas" />
              <ListGroup>
                {linked.map((p) => (
                  <PlannedRow
                    key={p.id}
                    purchase={p}
                    affordability={getAffordability(p, available, savedByGoal)}
                    onSelect={() => void navigate('/planes')}
                  />
                ))}
              </ListGroup>
            </StaggerItem>
          )}

          <StaggerItem as="section">
            <SectionHeader title="Historial" />
            {history.length === 0 ? (
              <ListGroup>
                <EmptyState
                  compact
                  icon={History}
                  color="gray"
                  title="Sin aportaciones"
                  description="Cuando apartes dinero para este objetivo aparecerá aquí."
                />
              </ListGroup>
            ) : (
              <ListGroup>
                {history.map((c) => (
                  <ListRow
                    key={c.id}
                    onClick={() => {
                      setSelected(c)
                    }}
                    leading={
                      <IconTile
                        icon={c.amount > 0 ? ArrowDownToLine : ArrowUpFromLine}
                        color={c.amount > 0 ? goal.color : 'gray'}
                        size="sm"
                      />
                    }
                    title={c.amount > 0 ? 'Apartado' : 'Retirado'}
                    subtitle={formatDayHeading(c.date)}
                    trailing={
                      <Money
                        cents={c.amount}
                        sign
                        className={c.amount > 0 ? 'font-semibold' : 'font-semibold text-label-2'}
                      />
                    }
                  />
                ))}
              </ListGroup>
            )}
          </StaggerItem>
        </div>
      </div>

      <ContributionSheet
        open={mode !== null}
        onOpenChange={(open) => {
          if (!open) setMode(null)
        }}
        mode={mode ?? 'deposit'}
        goalId={goal.id}
      />
      <GoalSheet
        open={editing}
        onOpenChange={setEditing}
        goal={goal}
        onDeleted={() => void navigate('/objetivos')}
      />
      <ContributionDetailSheet
        contribution={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      />
    </Stagger>
  )
}
