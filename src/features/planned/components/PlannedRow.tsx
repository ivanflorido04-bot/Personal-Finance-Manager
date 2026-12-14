import { CircleCheck } from 'lucide-react'

import { IconTile, ListRow, Money } from '@/components/ui'
import { getCategory } from '@/features/transactions'
import { cn } from '@/lib/cn'
import { daysUntil, formatShortDate } from '@/lib/dates'
import { type Affordability } from '@/lib/finance'
import { formatMoney } from '@/lib/money'
import { type PlannedPurchase } from '@/types/models'

interface PlannedRowProps {
  purchase: PlannedPurchase
  affordability: Affordability
  goalName?: string | undefined
  onSelect: () => void
}

function whenLabel(purchase: PlannedPurchase) {
  if (purchase.status === 'done' && purchase.doneAt)
    return `Comprado ${formatShortDate(purchase.doneAt).toLowerCase()}`
  if (!purchase.date) return 'Sin fecha'
  const days = daysUntil(purchase.date)
  if (days < 0) return `Previsto ${formatShortDate(purchase.date).toLowerCase()} · pasado`
  if (days <= 1) return formatShortDate(purchase.date)
  if (days <= 30) return `En ${days} días`
  return formatShortDate(purchase.date)
}

export function PlannedRow({ purchase, affordability, goalName, onSelect }: PlannedRowProps) {
  const category = getCategory(purchase.categoryId)
  const done = purchase.status === 'done'
  const subtitle = [
    whenLabel(purchase),
    purchase.priority === 'need' ? 'Necesario' : 'Capricho',
    goalName,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <ListRow
      onClick={onSelect}
      leading={
        <IconTile
          icon={done ? CircleCheck : category.icon}
          color={done ? 'green' : category.color}
        />
      }
      title={<span className={cn(done && 'text-label-2')}>{purchase.name}</span>}
      subtitle={subtitle}
      trailing={
        <div className="flex flex-col items-end">
          <Money cents={purchase.amount} className={cn('font-semibold', done && 'text-label-2')} />
          {!done && (
            <span
              className={cn(
                'text-[12px] font-medium',
                affordability.affordable ? 'text-green' : 'text-orange',
              )}
            >
              {affordability.affordable
                ? 'Asequible'
                : `Faltan ${formatMoney(affordability.missing)}`}
            </span>
          )}
        </div>
      }
    />
  )
}
