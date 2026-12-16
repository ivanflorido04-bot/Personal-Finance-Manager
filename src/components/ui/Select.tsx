import { Check, ChevronDown } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  type ComponentProps,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import { useEscapeWithin } from '@/hooks/useEscapeWithin'
import { cn } from '@/lib/cn'
import { easeIOS } from '@/lib/motion'
import { assignRef, observeNativeValue, setNativeValue } from '@/lib/nativeValue'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps extends Omit<ComponentProps<'select'>, 'children' | 'size' | 'multiple'> {
  options: readonly SelectOption[]
  /** `md`: campo de formulario; `sm`: filtro compacto. */
  size?: 'md' | 'sm'
  placeholder?: string
}

const OPTION_HEIGHT = 40
const LIST_PADDING = 12
const MAX_LIST_HEIGHT = 288

const sizes = {
  md: 'h-12 w-full rounded-[14px] pl-4 pr-3.5 text-[16px] gap-3',
  sm: 'h-[38px] rounded-[12px] pl-3.5 pr-3 text-[13px] font-semibold gap-2',
} as const

/** Contenedor con scroll más cercano (p. ej. el cuerpo de una hoja) o la ventana. */
function visibleArea(el: Element) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll') {
      const r = node.getBoundingClientRect()
      return { top: Math.max(r.top, 0), bottom: Math.min(r.bottom, window.innerHeight) }
    }
  }
  return { top: 0, bottom: window.innerHeight }
}

/**
 * Desplegable propio con el lenguaje visual de los campos.
 *
 * Un `<select>` nativo oculto conserva el valor y recibe `register()` o
 * `value`/`onChange` tal cual; la lista visible se abre con una animación corta,
 * se gira hacia arriba si no cabe debajo y se maneja con el teclado como un
 * listbox: flechas, Inicio/Fin, Intro/Espacio, Esc (sin cerrar la hoja) y escribir para buscar.
 */
export function Select({
  options,
  size = 'md',
  placeholder = 'Elegir…',
  id,
  className,
  disabled,
  ref,
  'aria-invalid': ariaInvalid,
  'aria-describedby': describedBy,
  'aria-label': ariaLabel,
  ...selectProps
}: SelectProps) {
  const nativeRef = useRef<HTMLSelectElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const typeahead = useRef({
    text: '',
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  })
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [placement, setPlacement] = useState<'down' | 'up'>('down')
  const reduce = Boolean(useReducedMotion())
  const listId = useId()
  const valueId = useId()

  const setRefs = useCallback(
    (el: HTMLSelectElement | null) => {
      nativeRef.current = el
      assignRef(ref, el)
    },
    [ref],
  )

  useLayoutEffect(() => {
    const el = nativeRef.current
    if (!el) return
    return observeNativeValue(el, setValue)
  }, [])

  // React marca la opción elegida sin pasar por `value` (select controlado): se relee.
  const controlled = selectProps.value
  useLayoutEffect(() => {
    const el = nativeRef.current
    if (el) setValue(el.value)
  }, [controlled, options])

  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = options[selectedIndex]

  const openList = () => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const area = visibleArea(trigger)
    const height = Math.min(options.length * OPTION_HEIGHT + LIST_PADDING, MAX_LIST_HEIGHT)
    const below = area.bottom - rect.bottom
    const above = rect.top - area.top
    setPlacement(below < height + 8 && above > below ? 'up' : 'down')
    setActive(Math.max(selectedIndex, 0))
    setOpen(true)
  }

  const close = useCallback((focusTrigger = true) => {
    setOpen(false)
    if (focusTrigger) triggerRef.current?.focus({ preventScroll: true })
  }, [])

  const choose = (index: number) => {
    const option = options[index]
    const el = nativeRef.current
    if (option && el && el.value !== option.value) setNativeValue(el, option.value)
    close()
  }

  useEscapeWithin(open, rootRef, close)

  // Al abrir, el foco pasa a la lista y la opción elegida queda a la vista.
  useEffect(() => {
    if (!open) return
    const list = listRef.current
    list?.focus({ preventScroll: true })
    list?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, close])

  useEffect(() => {
    if (open)
      listRef.current
        ?.querySelector(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const onListKeyDown = (event: KeyboardEvent) => {
    const last = options.length - 1
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActive((i) => Math.min(i + 1, last))
        return
      case 'ArrowUp':
        event.preventDefault()
        setActive((i) => Math.max(i - 1, 0))
        return
      case 'Home':
        event.preventDefault()
        setActive(0)
        return
      case 'End':
        event.preventDefault()
        setActive(last)
        return
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(active)
        return
      case 'Tab':
        close(false)
        return
    }
    // Buscar escribiendo: salta a la primera opción que empieza por lo tecleado.
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
      const state = typeahead.current
      clearTimeout(state.timer)
      state.text += event.key.toLowerCase()
      state.timer = setTimeout(() => {
        state.text = ''
      }, 600)
      const match = options.findIndex((option) => option.label.toLowerCase().startsWith(state.text))
      if (match >= 0) setActive(match)
    }
  }

  const up = placement === 'up'

  return (
    <div ref={rootRef} className={cn('relative', size === 'md' && 'w-full', className)}>
      <select
        {...selectProps}
        ref={setRefs}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onFocus={() => triggerRef.current?.focus()}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        data-invalid={ariaInvalid === true || ariaInvalid === 'true' ? '' : undefined}
        aria-describedby={[valueId, describedBy].filter(Boolean).join(' ')}
        data-field-trigger=""
        data-open={open ? '' : undefined}
        data-filled={selected ? '' : undefined}
        onClick={() => {
          if (open) close()
          else openList()
        }}
        onKeyDown={(event) => {
          if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
            event.preventDefault()
            openList()
          }
        }}
        className={cn('flex w-full field cursor-pointer items-center text-left', sizes[size])}
      >
        <span
          id={valueId}
          className={cn('min-w-0 flex-1 truncate', selected ? 'text-label' : 'text-label-3')}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'shrink-0 field-icon',
            size === 'sm' ? 'size-3.5' : 'size-4',
            open && 'rotate-180',
          )}
          strokeWidth={2.2}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabel ? undefined : id}
            aria-activedescendant={`${listId}-${active}`}
            onKeyDown={onListKeyDown}
            initial={{ opacity: 0, scale: reduce ? 1 : 0.96, y: reduce ? 0 : up ? 6 : -6 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: reduce
                ? { duration: 0 }
                : { type: 'spring', bounce: 0.14, visualDuration: 0.26 },
            }}
            exit={{
              opacity: 0,
              scale: reduce ? 1 : 0.97,
              y: reduce ? 0 : up ? 4 : -4,
              transition: { duration: reduce ? 0 : 0.14, ease: easeIOS },
            }}
            style={{ maxHeight: MAX_LIST_HEIGHT, transformOrigin: up ? 'bottom' : 'top' }}
            className={cn(
              'absolute left-0 z-30 min-w-full overflow-y-auto overscroll-contain rounded-[16px] bg-elevated p-1.5 shadow-float outline-none',
              size === 'sm' && 'min-w-52',
              up ? 'bottom-full mb-2' : 'top-full mt-2',
            )}
          >
            {options.map((option, index) => {
              const isSelected = option.value === value
              return (
                // El teclado se maneja en la lista (aria-activedescendant), no en cada opción.
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <li
                  key={option.value}
                  id={`${listId}-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onPointerMove={() => {
                    setActive(index)
                  }}
                  onClick={() => {
                    choose(index)
                  }}
                  className={cn(
                    'flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-3 text-[15px] transition-colors duration-150',
                    index === active ? 'bg-fill-2' : 'bg-transparent',
                    isSelected ? 'font-semibold text-label' : 'text-label',
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  <Check
                    className={cn(
                      'size-4 shrink-0 text-accent transition-[opacity,transform] duration-200 ease-ios',
                      isSelected ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
                    )}
                    strokeWidth={2.6}
                  />
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
