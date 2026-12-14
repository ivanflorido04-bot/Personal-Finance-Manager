import { type LucideProps } from 'lucide-react'
import { createElement } from 'react'

import { getGoalIcon } from '../appearance'

/** Pinta el icono de un objetivo a partir de su clave guardada. */
export function GoalIcon({ name, ...props }: LucideProps & { name: string }) {
  return createElement(getGoalIcon(name), props)
}
