import { type ComponentProps } from 'react'

import { cn } from '@/lib/cn'

const variants = {
  primary:
    'bg-accent bg-linear-to-b from-white/14 to-transparent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_1px_2px_rgb(0_0_0/0.12),0_4px_12px_-4px_color-mix(in_oklab,var(--accent)_55%,transparent)] hover:brightness-[1.07]',
  tinted: 'bg-accent/11 text-accent hover:bg-accent/16',
  secondary: 'bg-surface text-label shadow-card hover:shadow-card-hover',
  plain: 'text-accent hover:bg-fill-2',
  destructive:
    'bg-red bg-linear-to-b from-white/12 to-transparent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_1px_2px_rgb(0_0_0/0.12)] hover:brightness-[1.07]',
  'destructive-tinted': 'bg-red/11 text-red hover:bg-red/16',
} as const

const sizes = {
  sm: 'h-8 px-3.5 text-[13px] rounded-full gap-1.5',
  md: 'h-11 px-5 text-[15px] rounded-[14px] gap-2',
  lg: 'h-[52px] px-6 text-[16px] rounded-[16px] gap-2',
  icon: 'size-9 rounded-full',
} as const

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  fullWidth?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center font-semibold tracking-[-0.012em] whitespace-nowrap select-none',
        'transition-[transform,background-color,box-shadow,filter,opacity] duration-200 ease-ios active:scale-[0.96] active:duration-100',
        'disabled:pointer-events-none disabled:opacity-40',
        '[&_svg]:size-[1.1em] [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        fullWidth ? 'w-full min-w-0 flex-1' : 'shrink-0',
        className,
      )}
      {...props}
    />
  )
}
