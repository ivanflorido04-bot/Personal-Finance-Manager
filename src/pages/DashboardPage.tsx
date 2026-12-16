import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { ArrowLeftRight, CalendarClock, Plus, Settings, Target } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { PageHeader } from '@/components/layout'
import { Button, EmptyState, ListGroup, SectionHeader, Stagger, StaggerItem } from '@/components/ui'
import { BalanceCard, SummaryTiles } from '@/features/dashboard'
import { ContributionSheet, GoalCard } from '@/features/goals'
import { ChargeNotices } from '@/features/recurring'
import { PlannedRow, usePendingPlanned } from '@/features/planned'
import { MovementRow, useGoalsById, useMovements, useMovementSheets } from '@/features/transactions'
import { getAffordability } from '@/lib/finance'
import { useBalances, useFinanceStore, useSavedByGoal } from '@/store'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 6) return 'Buenas noches'
  if (hour < 14) return 'Buenos días'
  if (hour < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

export function DashboardPage() {
  const navigate = useNavigate()
  const name = useFinanceStore((s) => s.profile?.name ?? '')
  const goals = useFinanceStore((s) => s.goals)
  const goalsById = useGoalsById()
  const savedByGoal = useSavedByGoal()
  const { available } = useBalances()
  const movements = useMovements()
  const pending = usePendingPlanned()
  const { openNew, openMovement, sheets } = useMovementSheets()
  const [saving, setSaving] = useState(false)

  const topGoals = useMemo(
    () =>
      [...goals]
        .sort((a, b) => (savedByGoal.get(b.id) ?? 0) - (savedByGoal.get(a.id) ?? 0))
        .slice(0, 3),
    [goals, savedByGoal],
  )

  const date = format(new Date(), "EEEE, d 'de' MMMM", { locale: es })

  return (
    <Stagger>
      <StaggerItem>
        <PageHeader
          eyebrow={date}
          title={name ? `${greeting()}, ${name}` : greeting()}
          actions={
            <>
              <Link
                to="/ajustes"
                aria-label="Ajustes"
                className="flex size-9 items-center justify-center rounded-full bg-surface text-label-2 shadow-card transition-[color,transform] duration-200 hover:text-label active:scale-95 md:hidden"
              >
                <Settings className="size-[18px]" strokeWidth={1.9} />
              </Link>
              <Button
                size="icon"
                aria-label="Nuevo movimiento"
                onClick={() => {
                  openNew()
                }}
              >
                <Plus strokeWidth={2.5} />
              </Button>
            </>
          }
        />
      </StaggerItem>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <ChargeNotices />
          <StaggerItem>
            <BalanceCard
              onIncome={() => {
                openNew('income')
              }}
              onExpense={() => {
                openNew('expense')
              }}
              onSave={() => {
                if (goals.length === 0) void navigate('/objetivos?nuevo=1')
                else setSaving(true)
              }}
            />
          </StaggerItem>
          <StaggerItem>
            <SummaryTiles />
          </StaggerItem>

          <StaggerItem as="section" className="pt-6">
            <SectionHeader
              title="Últimos movimientos"
              action={movements.length > 0 ? { label: 'Ver todo', to: '/movimientos' } : undefined}
            />
            {movements.length === 0 ? (
              <ListGroup>
                <EmptyState
                  compact
                  icon={ArrowLeftRight}
                  title="Aún no hay movimientos"
                  description="Apunta tu primer ingreso o gasto para empezar a ver cómo se mueve tu dinero."
                />
              </ListGroup>
            ) : (
              <ListGroup>
                {movements.slice(0, 5).map((m) => (
                  <MovementRow
                    key={m.item.id}
                    movement={m}
                    goals={goalsById}
                    onSelect={openMovement}
                    showDate
                  />
                ))}
              </ListGroup>
            )}
          </StaggerItem>
        </div>

        <div className="space-y-10">
          <StaggerItem as="section">
            <SectionHeader
              title="Objetivos"
              action={goals.length > 0 ? { label: 'Ver todos', to: '/objetivos' } : undefined}
            />
            {topGoals.length === 0 ? (
              <ListGroup>
                <EmptyState
                  compact
                  icon={Target}
                  color="green"
                  title="Crea tu primer objetivo"
                  description="Un viaje, un ordenador o un fondo para imprevistos."
                  action={
                    <Button
                      variant="tinted"
                      size="sm"
                      onClick={() => void navigate('/objetivos?nuevo=1')}
                    >
                      <Plus /> Nuevo objetivo
                    </Button>
                  }
                />
              </ListGroup>
            ) : (
              <div className="space-y-3">
                {topGoals.map((goal) => (
                  <GoalCard key={goal.id} goal={goal} saved={savedByGoal.get(goal.id) ?? 0} />
                ))}
              </div>
            )}
          </StaggerItem>

          <StaggerItem as="section">
            <SectionHeader
              title="Próximas compras"
              action={pending.length > 0 ? { label: 'Ver todas', to: '/planes' } : undefined}
            />
            {pending.length === 0 ? (
              <ListGroup>
                <EmptyState
                  compact
                  icon={CalendarClock}
                  color="orange"
                  title="Nada planificado"
                  description="Apunta lo que quieres comprar y sabrás si te lo puedes permitir."
                  action={
                    <Button
                      variant="tinted"
                      size="sm"
                      onClick={() => void navigate('/planes?nuevo=1')}
                    >
                      <Plus /> Planificar compra
                    </Button>
                  }
                />
              </ListGroup>
            ) : (
              <ListGroup>
                {pending.slice(0, 3).map((p) => (
                  <PlannedRow
                    key={p.id}
                    purchase={p}
                    affordability={getAffordability(p, available, savedByGoal)}
                    goalName={p.goalId ? goalsById.get(p.goalId)?.name : undefined}
                    onSelect={() => void navigate('/planes')}
                  />
                ))}
              </ListGroup>
            )}
          </StaggerItem>
        </div>
      </div>

      {sheets}
      <ContributionSheet open={saving} onOpenChange={setSaving} mode="deposit" />
    </Stagger>
  )
}
