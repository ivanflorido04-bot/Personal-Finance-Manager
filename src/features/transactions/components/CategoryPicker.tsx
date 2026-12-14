import { cn } from '@/lib/cn'
import { type TransactionType } from '@/types/models'
import { IconTile } from '@/components/ui'

import { categoriesFor } from '../categories'

interface CategoryPickerProps {
  type: TransactionType
  value: string
  onChange: (id: string) => void
  id?: string
}

export function CategoryPicker({ type, value, onChange, id }: CategoryPickerProps) {
  return (
    <div
      id={id}
      role="radiogroup"
      aria-label="Categoría"
      className="grid grid-cols-4 gap-2 sm:grid-cols-5"
    >
      {categoriesFor(type).map((category) => {
        const selected = category.id === value
        return (
          <button
            key={category.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              onChange(category.id)
            }}
            className={cn(
              'flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 transition-all duration-200 ease-ios active:scale-95',
              selected ? 'bg-surface shadow-card ring-2 ring-accent' : 'hover:bg-fill-2',
            )}
          >
            <IconTile icon={category.icon} color={category.color} size="md" solid={selected} />
            <span
              className={cn(
                'text-[12px] leading-tight',
                selected ? 'font-semibold' : 'text-label-2',
              )}
            >
              {category.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
