import { cn } from '@/lib/cn'

import { ChoiceGroup, ChoiceOption } from './glass'

interface SegmentedControlProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: readonly { value: T; label: string }[]
  label: string
  className?: string
}

/** Control segmentado (pocas opciones en una fila) con el cristal de `ChoiceGroup`. */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <ChoiceGroup
      label={label}
      value={value}
      onChange={onChange}
      radius={9}
      className={cn(
        'flex rounded-[12px] bg-fill-2 p-[3px] shadow-[inset_0_0_0_1px_var(--separator)]',
        className,
      )}
    >
      {options.map((option) => (
        <ChoiceOption
          key={option.value}
          value={option.value}
          className={cn(
            'relative h-8 flex-1 rounded-[9px] px-3 text-[13px] font-semibold text-label-2 transition-[color,transform] duration-200 not-data-glass-dragging:hover:text-label active:scale-[0.97] data-highlighted:text-label',
          )}
        >
          {option.label}
        </ChoiceOption>
      ))}
    </ChoiceGroup>
  )
}
