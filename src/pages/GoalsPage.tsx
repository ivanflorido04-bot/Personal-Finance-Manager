import { Plus, Target } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import { Button, Card, EmptyState, HeroMoney, Stagger, StaggerItem } from '@/components/ui'
import { GoalCard, GoalSheet } from '@/features/goals'
import { useBalances, useFinanceStore, useSavedByGoal } from '@/store'

export function GoalsPage() {
  const goals = useFinanceStore((s) => s.goals)
  const savedByGoal = useSavedByGoal()
  const { saved } = useBalances()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState(params.get('nuevo') === '1')

  const setOpen = (open: boolean) => {
    setCreating(open)
    if (!open && params.has('nuevo')) setParams({}, { replace: true })
  }

  return (
    <Stagger>
      <StaggerItem>
        <PageHeader
          title="Objetivos"
          actions={
            <Button
              size="icon"
              aria-label="Nuevo objetivo"
              onClick={() => {
                setOpen(true)
              }}
            >
              <Plus strokeWidth={2.5} />
            </Button>
          }
        />
      </StaggerItem>

      {goals.length === 0 ? (
        <StaggerItem>
          <Card>
            <EmptyState
              icon={Target}
              color="green"
              title="Ahorra con un propósito"
              description="Crea objetivos para lo que te importa: un viaje, el carnet de conducir o un fondo para imprevistos."
              action={
                <Button
                  onClick={() => {
                    setOpen(true)
                  }}
                >
                  <Plus /> Crear objetivo
                </Button>
              }
            />
          </Card>
        </StaggerItem>
      ) : (
        <div className="space-y-6">
          <StaggerItem>
            <Card className="p-6 surface-hero md:p-7">
              <p className="text-[14px] font-medium text-label-2">Total ahorrado</p>
              <HeroMoney
                cents={saved}
                className="mt-2 text-[40px] leading-none tracking-[-0.045em] md:text-[48px]"
              />
              <p className="mt-2 text-footnote text-label-2">
                Repartido en {goals.length} {goals.length === 1 ? 'objetivo' : 'objetivos'}
              </p>
            </Card>
          </StaggerItem>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {goals.map((goal) => (
              <StaggerItem key={goal.id}>
                <GoalCard goal={goal} saved={savedByGoal.get(goal.id) ?? 0} />
              </StaggerItem>
            ))}
          </div>
        </div>
      )}

      <GoalSheet
        open={creating}
        onOpenChange={setOpen}
        onCreated={(id) => void navigate(`/objetivos/${id}`)}
      />
    </Stagger>
  )
}
