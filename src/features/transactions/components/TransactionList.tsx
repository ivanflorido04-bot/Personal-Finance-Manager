import { ListGroup } from '@/components/ui'
import { formatDayHeading } from '@/lib/dates'
import { groupByDate, sumBy, type Movement } from '@/lib/finance'
import { Money } from '@/components/ui'
import { type Goal } from '@/types/models'

import { MovementRow } from './MovementRow'

interface TransactionListProps {
  movements: readonly Movement[]
  goals: Map<string, Goal>
  onSelect: (movement: Movement) => void
}

/** Movimientos agrupados por día, con el saldo neto de cada día. */
export function TransactionList({ movements, goals, onSelect }: TransactionListProps) {
  const groups = groupByDate(movements)
  return (
    <div className="animate-[fade-up_420ms_var(--ease-out-soft)] space-y-7">
      {groups.map((group) => {
        const net = sumBy(group.items, (m) =>
          m.kind === 'transaction'
            ? m.item.type === 'income'
              ? m.item.amount
              : -m.item.amount
            : 0,
        )
        return (
          <section key={group.date} aria-label={formatDayHeading(group.date)}>
            <div className="mb-2 flex items-baseline justify-between px-1">
              <h3 className="overline">{formatDayHeading(group.date)}</h3>
              {net !== 0 && (
                <Money cents={net} sign className="text-footnote font-medium text-label-2" />
              )}
            </div>
            <ListGroup>
              {group.items.map((movement) => (
                <MovementRow
                  key={movement.item.id}
                  movement={movement}
                  goals={goals}
                  onSelect={onSelect}
                />
              ))}
            </ListGroup>
          </section>
        )
      })}
    </div>
  )
}
