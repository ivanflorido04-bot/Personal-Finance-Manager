import { cn } from '@/lib/cn'

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  id?: string
  className?: string
}

/** Interruptor al estilo de iOS. */
export function Switch({ checked, onChange, label, id, className }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        onChange(!checked)
      }}
      className={cn(
        'relative h-[31px] w-[51px] shrink-0 cursor-pointer rounded-full transition-colors duration-300 ease-ios',
        checked ? 'bg-green' : 'bg-fill',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute top-[2px] left-[2px] size-[27px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.2),0_0_0_0.5px_rgb(0_0_0/0.04)] transition-transform duration-300 ease-ios',
          checked && 'translate-x-5',
        )}
      />
    </button>
  )
}
