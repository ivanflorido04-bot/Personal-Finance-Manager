import { Check, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

import { IconTile, Money, ProgressRing } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatShortDate } from '@/lib/dates'
import { getGoalProgress } from '@/lib/finance'
import { formatMoney, type Cents } from '@/lib/money'
import { type Goal } from '@/types/models'

import { getGoalIcon } from '../appearance'
import { GoalIcon } from './GoalIcon'

interface GoalCardProps {
  goal: Goal
  saved: Cents
  className?: string
}

export function GoalCard({ goal, saved, className }: GoalCardProps) {
  const progress = getGoalProgress(goal, saved)

  let detail: string
  if (progress.completed) detail = '¡Objetivo conseguido!'
  else if (goal.target === null) detail = 'Hucha sin meta'
  else if (progress.monthlyNeeded !== null && goal.deadline)
    detail = `${formatMoney(progress.monthlyNeeded)}/mes hasta ${formatShortDate(goal.deadline)}`
  else detail = `Faltan ${formatMoney(progress.remaining)}`

  return (
    <Link
      to={`/objetivos/${goal.id}`}
      className={cn(
        'group flex lift items-center gap-4 rounded-[24px] bg-surface p-4 pr-5 shadow-card',
        className,
      )}
    >
      {progress.ratio === null ? (
        <IconTile icon={getGoalIcon(goal.icon)} color={goal.color} size="lg" />
      ) : (
        <ProgressRing
          value={progress.ratio}
          color={goal.color}
          size={56}
          stroke={6}
          label={`Progreso de ${goal.name}`}
        >
          {progress.completed ? (
            <Check className="size-6" style={{ color: `var(--${goal.color})` }} strokeWidth={2.5} />
          ) : (
            <GoalIcon
              name={goal.icon}
              className="size-5"
              style={{ color: `var(--${goal.color})` }}
              strokeWidth={2}
            />
          )}
        </ProgressRing>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold tracking-[-0.015em]">{goal.name}</p>
        <p className="mt-1 text-[14px]">
          <Money cents={saved} className="font-semibold" />
          {goal.target !== null && (
            <span className="text-label-2">
              {' '}
              de <Money cents={goal.target} />
            </span>
          )}
        </p>
        <p
          className={cn(
            'mt-1 truncate text-footnote',
            progress.completed ? 'text-green' : 'text-label-2',
          )}
        >
          {detail}
        </p>
      </div>
      <ChevronRight
        className="size-4 shrink-0 text-label-3 transition-transform duration-200 ease-ios group-hover:translate-x-0.5"
        strokeWidth={2.5}
      />
    </Link>
  )
}
