import { Bell, Plus, Repeat } from 'lucide-react'
import { useMemo } from 'react'

import {
  Button,
  Card,
  EmptyState,
  HeroMoney,
  ListGroup,
  SectionHeader,
  StaggerItem,
} from '@/components/ui'
import { today as getToday } from '@/lib/dates'
import { sumBy } from '@/lib/finance'
import { formatMoney } from '@/lib/money'
import { daysFrom, monthlyEquivalent, nextCharge, yearlyTotal } from '@/lib/recurring'
import { useFinanceStore } from '@/store'

import { RecurringRow } from './RecurringRow'

function inDays(days: number) {
  if (days === 0) return 'hoy'
  if (days === 1) return 'mañana'
  return `en ${days} días`
}

/** Pestaña «Recurrentes» de Planes: total al mes, próximos cobros, anuales y en pausa. */
export function RecurringOverview({ onCreate }: { onCreate: () => void }) {
  const recurring = useFinanceStore((s) => s.recurring)
  const today = getToday()

  const { active, upcoming, yearly, paused, next } = useMemo(() => {
    const activeItems = recurring.filter((r) => r.pausedAt === null)
    const withNext = activeItems
      .map((r) => ({ r, date: nextCharge(r, today) ?? '9999-12-31' }))
      .sort((a, b) => a.date.localeCompare(b.date))
    return {
      active: activeItems,
      upcoming: withNext.filter(({ r }) => r.frequency !== 'yearly').map(({ r }) => r),
      yearly: withNext.filter(({ r }) => r.frequency === 'yearly').map(({ r }) => r),
      paused: recurring.filter((r) => r.pausedAt !== null),
      next: withNext[0],
    }
  }, [recurring, today])

  if (recurring.length === 0) {
    return (
      <StaggerItem>
        <Card>
          <EmptyState
            icon={Repeat}
            color="indigo"
            title="Tus gastos fijos, en piloto automático"
            description="Apunta una vez Spotify, el abono o el gimnasio y se añadirán solos cada vez que toque."
            action={
              <Button onClick={onCreate}>
                <Plus /> Añadir gasto recurrente
              </Button>
            }
          />
        </Card>
      </StaggerItem>
    )
  }

  const perMonth = sumBy(active, monthlyEquivalent)
  const perYear = sumBy(active, yearlyTotal)
  const nextDays = next ? daysFrom(today, next.date) : null

  return (
    <div className="space-y-10">
      <StaggerItem>
        <Card className="p-6 surface-hero">
          <p className="text-[14px] font-medium text-label-2">Gastos fijos al mes</p>
          <HeroMoney
            cents={perMonth}
            className="mt-1.5 text-[40px] leading-none tracking-[-0.045em]"
          />
          <p className="mt-2 text-footnote text-label-2">
            {active.length} {active.length === 1 ? 'activo' : 'activos'} · {formatMoney(perYear)} al
            año
          </p>
          {next && nextDays !== null && nextDays <= 7 && (
            <p className="mt-4 flex items-center gap-2.5 rounded-[14px] bg-orange/10 px-3 py-2.5 text-[13px] text-label">
              <Bell className="size-4 shrink-0 text-orange" strokeWidth={2.25} />
              <span>
                <strong className="font-semibold">{next.r.name}</strong> se cobra {inDays(nextDays)}{' '}
                · {formatMoney(next.r.amount)}
              </span>
            </p>
          )}
        </Card>
      </StaggerItem>

      {upcoming.length > 0 && (
        <StaggerItem as="section">
          <SectionHeader title="Próximos cobros" />
          <ListGroup>
            {upcoming.map((r) => (
              <RecurringRow key={r.id} recurring={r} today={today} />
            ))}
          </ListGroup>
        </StaggerItem>
      )}
      {yearly.length > 0 && (
        <StaggerItem as="section">
          <SectionHeader title="Anuales" />
          <ListGroup>
            {yearly.map((r) => (
              <RecurringRow key={r.id} recurring={r} today={today} />
            ))}
          </ListGroup>
        </StaggerItem>
      )}
      {paused.length > 0 && (
        <StaggerItem as="section">
          <SectionHeader title="En pausa" />
          <ListGroup>
            {paused.map((r) => (
              <RecurringRow key={r.id} recurring={r} today={today} />
            ))}
          </ListGroup>
        </StaggerItem>
      )}
    </div>
  )
}
