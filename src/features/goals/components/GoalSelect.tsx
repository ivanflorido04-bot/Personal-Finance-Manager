import { type ComponentProps } from 'react'

import { Select } from '@/components/ui'
import { type Goal } from '@/types/models'

interface GoalSelectProps extends Omit<ComponentProps<typeof Select>, 'options'> {
  goals: readonly Goal[]
  emptyLabel?: string
}

/** Desplegable de objetivos (con una opción vacía opcional). */
export function GoalSelect({ goals, emptyLabel, ...props }: GoalSelectProps) {
  const options = [
    ...(emptyLabel !== undefined ? [{ value: '', label: emptyLabel }] : []),
    ...goals.map((goal) => ({ value: goal.id, label: goal.name })),
  ]
  return <Select options={options} {...props} />
}
