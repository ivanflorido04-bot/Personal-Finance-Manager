import { ChevronsUpDown } from 'lucide-react'
import { type ComponentProps } from 'react'

import { cn } from '@/lib/cn'
import { type Goal } from '@/types/models'

interface GoalSelectProps extends ComponentProps<'select'> {
  goals: readonly Goal[]
  emptyLabel?: string
}

export function GoalSelect({ goals, emptyLabel, className, ...props }: GoalSelectProps) {
  return (
    <div className="relative">
      <select
        className={cn(
          'h-12 w-full cursor-pointer appearance-none rounded-xl bg-surface pr-10 pl-4 text-[16px] text-label shadow-card outline-none',
          'focus-visible:outline-2 focus-visible:outline-accent aria-invalid:outline-2 aria-invalid:outline-red',
          className,
        )}
        {...props}
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {goals.map((goal) => (
          <option key={goal.id} value={goal.id}>
            {goal.name}
          </option>
        ))}
      </select>
      <ChevronsUpDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-label-2" />
    </div>
  )
}
