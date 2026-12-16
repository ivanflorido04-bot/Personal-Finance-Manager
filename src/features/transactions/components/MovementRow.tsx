import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react'

import { IconTile, ListRow, Money } from '@/components/ui'
import { getGoalIcon } from '@/features/goals/appearance'
import { formatShortDate } from '@/lib/dates'
import { type Movement } from '@/lib/finance'
import { type Goal } from '@/types/models'

import { getCategory } from '../categories'

interface MovementRowProps {
  movement: Movement
  goals: Map<string, Goal>
  onSelect: (movement: Movement) => void
  showDate?: boolean
}

export function MovementRow({ movement, goals, onSelect, showDate = false }: MovementRowProps) {
  const select = () => {
    onSelect(movement)
  }

  if (movement.kind === 'transaction') {
    const t = movement.item
    const category = getCategory(t.categoryId)
    const subtitle = [t.note ? category.name : null, showDate ? formatShortDate(t.date) : null]
      .filter(Boolean)
      .join(' · ')
    return (
      <ListRow
        onClick={select}
        leading={<IconTile icon={category.icon} color={category.color} />}
        title={t.note || category.name}
        subtitle={
          t.recurringId ? (
            <span className="flex items-center gap-1.5">
              <span className="truncate">{subtitle || category.name}</span>
              <span className="shrink-0 rounded-full bg-indigo/12 px-1.5 py-px text-[11px] font-semibold text-indigo">
                Fijo
              </span>
            </span>
          ) : (
            subtitle || undefined
          )
        }
        trailing={
          <Money
            cents={t.type === 'income' ? t.amount : -t.amount}
            sign
            className={t.type === 'income' ? 'font-semibold text-income' : 'font-semibold'}
          />
        }
      />
    )
  }

  const c = movement.item
  const goal = goals.get(c.goalId)
  const deposit = c.amount > 0
  return (
    <ListRow
      onClick={select}
      leading={
        <IconTile
          icon={goal ? getGoalIcon(goal.icon) : deposit ? ArrowDownToLine : ArrowUpFromLine}
          color={goal?.color ?? 'gray'}
        />
      }
      title={
        deposit ? `Ahorro · ${goal?.name ?? 'Objetivo'}` : `Retirada · ${goal?.name ?? 'Objetivo'}`
      }
      subtitle={[
        deposit ? 'Apartado del disponible' : 'Vuelve al disponible',
        showDate ? formatShortDate(c.date) : null,
      ]
        .filter(Boolean)
        .join(' · ')}
      trailing={<Money cents={Math.abs(c.amount)} className="font-semibold text-label-2" />}
    />
  )
}
