import { type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/cn'
import { tintStyle } from '@/lib/tint'
import { type ColorKey } from '@/types/models'

const sizes = {
  sm: 'size-8 rounded-[9px] [&_svg]:size-4',
  md: 'size-10 rounded-[12px] [&_svg]:size-5',
  lg: 'size-14 rounded-[16px] [&_svg]:size-7',
} as const

interface IconTileProps {
  icon: LucideIcon
  color: ColorKey
  size?: keyof typeof sizes
  solid?: boolean
  className?: string
}

/** Icono sobre un cuadrado redondeado de color suave, como en los Ajustes de iOS. */
export function IconTile({
  icon: Icon,
  color,
  size = 'md',
  solid = false,
  className,
}: IconTileProps) {
  return (
    <span
      aria-hidden
      style={tintStyle(color)}
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        solid ? 'bg-(--tint) text-white' : 'tinted',
        sizes[size],
        className,
      )}
    >
      <Icon strokeWidth={2} />
    </span>
  )
}
