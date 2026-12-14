import { type ComponentProps, type ReactNode, useId } from 'react'

import { cn } from '@/lib/cn'

interface FieldProps {
  label: string
  error?: string | undefined
  hint?: string | undefined
  children: (props: {
    id: string
    'aria-invalid': boolean
    'aria-describedby'?: string
  }) => ReactNode
  className?: string
}

/** Etiqueta + control + mensaje de error, con los atributos de accesibilidad conectados. */
export function Field({ label, error, hint, children, className }: FieldProps) {
  const id = useId()
  const messageId = `${id}-msg`
  const message = error ?? hint
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block px-1 text-[13px] font-medium text-label-2">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        ...(message ? { 'aria-describedby': messageId } : {}),
      })}
      {message && (
        <p id={messageId} className={cn('px-1 text-[13px]', error ? 'text-red' : 'text-label-2')}>
          {message}
        </p>
      )}
    </div>
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-12 w-full rounded-xl bg-surface px-4 text-[16px] text-label shadow-card outline-none',
        'placeholder:text-label-3 focus-visible:outline-2 focus-visible:outline-accent',
        'aria-invalid:outline-2 aria-invalid:outline-red',
        className,
      )}
      {...props}
    />
  )
}

/** Campo de importe grande y centrado. Admite "12,50" o "12.50". */
export function AmountInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-center gap-1 rounded-2xl bg-surface px-4 py-5 shadow-card',
        'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-accent',
        'has-[input[aria-invalid=true]]:outline-2 has-[input[aria-invalid=true]]:outline-red',
        className,
      )}
    >
      <input
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        className="w-full min-w-0 bg-transparent text-center text-[44px] leading-none font-semibold tabular outline-none placeholder:text-label-3"
        {...props}
      />
      <span className="text-[28px] font-semibold text-label-2" aria-hidden>
        €
      </span>
    </div>
  )
}
