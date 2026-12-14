import { type CSSProperties } from 'react'

import { type ColorKey } from '@/types/models'

/** Define la variable --tint para las utilidades `tinted`, `bg-(--tint)`, etc. */
export function tintStyle(color: ColorKey): CSSProperties {
  return { '--tint': `var(--${color})` } as CSSProperties
}
