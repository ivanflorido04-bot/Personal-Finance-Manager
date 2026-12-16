import { type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/cn'
import { tintStyle } from '@/lib/tint'
import { type ColorKey } from '@/types/models'

const sizes = {
  sm: 'size-8 rounded-[10px] [&_svg]:size-4',
  md: 'size-10 rounded-[13px] [&_svg]:size-[19px]',
  lg: 'size-14 rounded-[18px] [&_svg]:size-7',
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
        solid
          ? 'bg-(--tint) bg-linear-to-b from-white/18 to-transparent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]'
          : 'tinted',
        sizes[size],
        className,
      )}
    >
      <Icon strokeWidth={1.9} />
    </span>
  )
}
