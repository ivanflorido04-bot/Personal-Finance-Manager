import { motion } from 'motion/react'
import { useId } from 'react'

import { cn } from '@/lib/cn'

interface SegmentedControlProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: readonly { value: T; label: string }[]
  label: string
  className?: string
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: SegmentedControlProps<T>) {
  const id = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('relative flex rounded-[10px] bg-fill p-0.5', className)}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              onChange(option.value)
            }}
            className={cn(
              'relative z-10 h-8 flex-1 cursor-pointer rounded-[8px] px-3 text-[13px] font-semibold transition-colors',
              selected ? 'text-label' : 'text-label-2 hover:text-label',
            )}
          >
            {selected && (
              <motion.span
                layoutId={`segment-${id}`}
                className="absolute inset-0 -z-10 rounded-[8px] bg-surface shadow-[0_1px_3px_rgb(0_0_0/0.12)] dark:bg-[#636366]"
                transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
              />
            )}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
