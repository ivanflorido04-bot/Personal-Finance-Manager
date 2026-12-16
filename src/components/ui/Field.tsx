import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  type ChangeEvent,
  type ComponentProps,
  type InputEvent as ReactInputEvent,
  type ReactNode,
  useId,
} from 'react'

import { cn } from '@/lib/cn'
import { easeIOS } from '@/lib/motion'
import { sanitizeAmountInput } from '@/lib/money'

import { DateInput } from './DateInput'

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

/**
 * Etiqueta + control + mensaje de error, con los atributos de accesibilidad conectados.
 * La etiqueta toma el acento mientras el campo tiene el foco, y el mensaje aparece y
 * desaparece desplegándose (sin que el formulario salte).
 */
export function Field({ label, error, hint, children, className }: FieldProps) {
  const id = useId()
  const messageId = `${id}-msg`
  const message = error ?? hint
  const reduce = Boolean(useReducedMotion())
  const duration = reduce ? 0 : 0.26

  return (
    <div className={cn('group/field', className)}>
      <label
        htmlFor={id}
        className={cn(
          'mb-1.5 block px-1 text-footnote font-medium transition-colors duration-200 ease-ios',
          error ? 'text-red' : 'text-label-2 group-focus-within/field:text-accent',
        )}
      >
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        ...(message ? { 'aria-describedby': messageId } : {}),
      })}
      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration, ease: easeIOS }}
            className="overflow-hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={error ? `error-${error}` : 'hint'}
                id={messageId}
                initial={{ opacity: 0, y: reduce ? 0 : -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduce ? 0 : 4 }}
                transition={{ duration, ease: easeIOS }}
                className={cn('px-1 pt-1.5 text-footnote', error ? 'text-red' : 'text-label-2')}
              >
                {message}
              </motion.p>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Clases base de un campo de una línea (texto, importe pequeño…). */
const inputClass =
  'h-12 w-full rounded-[14px] field px-4 text-[16px] text-label placeholder:text-label-3 placeholder:transition-colors focus:placeholder:text-label-3/70'

/**
 * Campo de texto. Con `type="date"` muestra el selector de fecha propio de la app,
 * así todos los formularios lo usan sin cambiar nada.
 */
export function Input({ className, type, ...props }: ComponentProps<'input'>) {
  if (type === 'date') return <DateInput className={className} {...props} />
  return <input type={type} className={cn(inputClass, className)} {...props} />
}

/** Área de texto con el mismo lenguaje visual que el resto de campos. */
export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      className={cn(
        'block min-h-24 w-full field resize-none rounded-[14px] px-4 py-3 text-[16px] leading-[1.45] text-label placeholder:text-label-3',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Manejadores que hacen que un campo solo acepte importes: cifras, punto y coma.
 * - Al teclear, bloquea el carácter antes de que aparezca (sin parpadeos).
 * - Al pegar o autocompletar, limpia el texto y conserva la posición del cursor.
 * Llama después al `onChange` original, así react-hook-form recibe el valor limpio.
 */
function amountHandlers({
  onChange,
  onBeforeInput,
}: Pick<ComponentProps<'input'>, 'onChange' | 'onBeforeInput'>) {
  return {
    onBeforeInput: (event: ReactInputEvent<HTMLInputElement>) => {
      onBeforeInput?.(event)
      const { data } = event
      if (!data) return
      const input = event.currentTarget
      const start = input.selectionStart ?? input.value.length
      const end = input.selectionEnd ?? start
      const next = input.value.slice(0, start) + data + input.value.slice(end)
      if (sanitizeAmountInput(next) !== next) event.preventDefault()
    },
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const input = event.target
      const clean = sanitizeAmountInput(input.value)
      if (clean !== input.value) {
        const caret = input.selectionStart ?? input.value.length
        const cleanBeforeCaret = sanitizeAmountInput(input.value.slice(0, caret)).length
        input.value = clean
        input.setSelectionRange(cleanBeforeCaret, cleanBeforeCaret)
      }
      onChange?.(event)
    },
  }
}

/** Campo de texto para importes (cifras y separador decimal), con teclado numérico en móvil. */
export function DecimalInput({ onChange, onBeforeInput, ...props }: ComponentProps<'input'>) {
  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      {...props}
      {...amountHandlers({ onChange, onBeforeInput })}
    />
  )
}

/** Campo de importe grande y centrado. Admite "12,50" o "12.50" y nada más. */
export function AmountInput({
  className,
  onChange,
  onBeforeInput,
  ...props
}: ComponentProps<'input'>) {
  return (
    <div
      className={cn(
        'group/amount flex field items-baseline justify-center gap-1 rounded-[20px] px-4 py-6',
        className,
      )}
    >
      <input
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        className="w-full min-w-0 bg-transparent text-center text-[46px] leading-none font-semibold tabular tracking-[-0.04em] outline-none placeholder:text-label-3"
        {...props}
        {...amountHandlers({ onChange, onBeforeInput })}
      />
      <span
        className="text-[26px] font-medium text-label-3 transition-colors duration-200 ease-ios group-focus-within/amount:text-accent"
        aria-hidden
      >
        €
      </span>
    </div>
  )
}
