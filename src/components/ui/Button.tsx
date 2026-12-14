import { type ComponentProps } from 'react'

import { cn } from '@/lib/cn'

const variants = {
  primary: 'bg-accent text-white hover:brightness-110',
  tinted: 'bg-accent/12 text-accent hover:bg-accent/18',
  secondary: 'bg-fill text-label hover:bg-fill/80',
  plain: 'text-accent hover:bg-fill-2',
  destructive: 'bg-red text-white hover:brightness-110',
  'destructive-tinted': 'bg-red/12 text-red hover:bg-red/18',
} as const

const sizes = {
  sm: 'h-8 px-3 text-[13px] rounded-full gap-1.5',
  md: 'h-11 px-5 text-[15px] rounded-xl gap-2',
  lg: 'h-[52px] px-6 text-[17px] rounded-2xl gap-2',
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
        'inline-flex cursor-pointer items-center justify-center font-semibold whitespace-nowrap select-none',
        'transition-[transform,background-color,filter,opacity] duration-200 ease-ios active:scale-[0.97]',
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
