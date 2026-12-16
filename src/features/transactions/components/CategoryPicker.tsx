import { cn } from '@/lib/cn'
import { type TransactionType } from '@/types/models'
import { ChoiceGroup, ChoiceOption, IconTile } from '@/components/ui'

import { categoriesFor } from '../categories'

interface CategoryPickerProps {
  type: TransactionType
  value: string
  onChange: (id: string) => void
  id?: string
}

export function CategoryPicker({ type, value, onChange, id }: CategoryPickerProps) {
  return (
    <ChoiceGroup
      id={id}
      label="Categoría"
      value={value}
      onChange={onChange}
      radius={16}
      className="grid grid-cols-4 gap-2 sm:grid-cols-5"
    >
      {categoriesFor(type).map((category) => (
        <ChoiceOption
          key={category.id}
          value={category.id}
          className="flex flex-col items-center gap-1.5 rounded-[16px] px-1 py-2.5 transition-[background-color,transform] duration-200 ease-ios not-data-highlighted:not-data-glass-dragging:hover:bg-fill-2 active:scale-95"
        >
          {(selected) => (
            <>
              <IconTile icon={category.icon} color={category.color} size="md" solid={selected} />
              <span
                className={cn(
                  'text-[12px] leading-tight',
                  selected ? 'font-semibold' : 'text-label-2',
                )}
              >
                {category.name}
              </span>
            </>
          )}
        </ChoiceOption>
      ))}
    </ChoiceGroup>
  )
}
