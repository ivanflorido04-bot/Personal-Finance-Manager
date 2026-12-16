import { Pause } from 'lucide-react'

import { IconTile, ListRow, Money } from '@/components/ui'
import { getCategory } from '@/features/transactions'
import { cn } from '@/lib/cn'
import { formatShortDate } from '@/lib/dates'
import { daysFrom, nextCharge, ruleShort } from '@/lib/recurring'
import { type RecurringExpense } from '@/types/models'

function whenLabel(date: string, today: string) {
  const days = daysFrom(today, date)
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Mañana'
  if (days <= 7) return `En ${days} días`
  return formatShortDate(date)
}

export function RecurringRow({ recurring, today }: { recurring: RecurringExpense; today: string }) {
  const category = getCategory(recurring.categoryId)
  const next = nextCharge(recurring, today)
  const paused = next === null
  const soon = next !== null && daysFrom(today, next) <= 7

  return (
    <ListRow
      to={`/planes/recurrentes/${recurring.id}`}
      leading={
        <IconTile icon={paused ? Pause : category.icon} color={paused ? 'gray' : category.color} />
      }
      title={<span className={cn(paused && 'text-label-2')}>{recurring.name}</span>}
      subtitle={paused ? `${ruleShort(recurring)} · en pausa` : ruleShort(recurring)}
      trailing={
        <div className="flex flex-col items-end">
          <Money
            cents={recurring.amount}
            className={cn('font-semibold', paused && 'text-label-2')}
          />
          {next && (
            <span className={cn('text-[12px] font-medium', soon ? 'text-orange' : 'text-label-2')}>
              {whenLabel(next, today)}
            </span>
          )}
        </div>
      }
    />
  )
}
