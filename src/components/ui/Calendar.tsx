import {
  addDays,
  addMonths,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react'

import { cn } from '@/lib/cn'
import { type ISODate, toISODate } from '@/lib/dates'
import { easeIOS, springSnappy } from '@/lib/motion'

const WEEK_OPTIONS = { weekStartsOn: 1 } as const
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

interface CalendarProps {
  value: ISODate
  min?: ISODate | undefined
  max?: ISODate | undefined
  onSelect: (date: ISODate) => void
  onClear: () => void
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

function clamp(date: ISODate, min?: ISODate, max?: ISODate) {
  if (min && date < min) return min
  if (max && date > max) return max
  return date
}

/** 6 semanas completas: la rejilla mide siempre lo mismo y no salta al cambiar de mes. */
function monthGrid(month: Date) {
  const start = startOfWeek(startOfMonth(month), WEEK_OPTIONS)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

/**
 * Calendario mensual. La selección se desliza de un día a otro, los meses entran
 * desde el lado hacia el que se avanza y se maneja por completo con el teclado:
 * flechas (día/semana), Re Pág/Av Pág (mes), Inicio/Fin (semana) e Intro.
 */
export function Calendar({ value, min, max, onSelect, onClear }: CalendarProps) {
  const reduce = Boolean(useReducedMotion())
  const today = toISODate(new Date())
  const initial = clamp(value === '' ? today : value, min, max)
  const [focused, setFocused] = useState<ISODate>(initial)
  const [month, setMonth] = useState(() => startOfMonth(parseISO(initial)))
  const [direction, setDirection] = useState(0)
  const gridRef = useRef<HTMLDivElement>(null)
  const shouldFocus = useRef(true)
  const groupId = useId()
  const days = useMemo(() => monthGrid(month), [month])

  // Lleva el foco al día activo al abrir y tras moverse con el teclado.
  useEffect(() => {
    if (!shouldFocus.current) return
    shouldFocus.current = false
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus()
  }, [focused, month])

  const showMonth = (next: Date) => {
    const target = startOfMonth(next)
    setDirection(target > month ? 1 : -1)
    setMonth(target)
  }

  const moveFocus = (next: Date) => {
    const iso = clamp(toISODate(next), min, max)
    const date = parseISO(iso)
    if (!isSameMonth(date, month)) showMonth(date)
    shouldFocus.current = true
    setFocused(iso)
  }

  const onGridKeyDown = (event: KeyboardEvent) => {
    const current = parseISO(focused)
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(current, -1),
      ArrowRight: () => addDays(current, 1),
      ArrowUp: () => addDays(current, -7),
      ArrowDown: () => addDays(current, 7),
      PageUp: () => addMonths(current, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(current, event.shiftKey ? 12 : 1),
      Home: () => startOfWeek(current, WEEK_OPTIONS),
      End: () => endOfWeek(current, WEEK_OPTIONS),
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      moveFocus(move())
    }
  }

  const disabled = (iso: ISODate) =>
    (min !== undefined && iso < min) || (max !== undefined && iso > max)
  const title = capitalize(format(month, 'MMMM yyyy', { locale: es }))
  const slide = reduce ? 0 : 28

  return (
    <div className="rounded-[20px] bg-elevated p-3 shadow-float">
      <div className="flex items-center justify-between px-1 pb-2">
        <div className="relative h-7 flex-1 overflow-hidden">
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.p
              key={title}
              custom={direction}
              aria-live="polite"
              initial={{ opacity: 0, y: direction * (reduce ? 0 : 10) }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction * (reduce ? 0 : -10) }}
              transition={{ duration: reduce ? 0 : 0.24, ease: easeIOS }}
              className="absolute inset-y-0 left-1 flex items-center text-[15px] font-semibold tracking-[-0.015em]"
            >
              {title}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => {
              showMonth(addMonths(month, -1))
            }}
            className="flex size-8 cursor-pointer items-center justify-center rounded-full text-accent transition-[background-color,transform] duration-200 ease-ios hover:bg-fill-2 active:scale-90"
          >
            <ChevronLeft className="size-[18px]" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => {
              showMonth(addMonths(month, 1))
            }}
            className="flex size-8 cursor-pointer items-center justify-center rounded-full text-accent transition-[background-color,transform] duration-200 ease-ios hover:bg-fill-2 active:scale-90"
          >
            <ChevronRight className="size-[18px]" strokeWidth={2.2} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 pb-1" aria-hidden>
        {WEEKDAYS.map((day) => (
          <span key={day} className="text-center text-[11px] font-semibold text-label-3">
            {day}
          </span>
        ))}
      </div>

      <div className="relative overflow-hidden">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={month.toISOString()}
            ref={gridRef}
            role="grid"
            aria-label={title}
            onKeyDown={onGridKeyDown}
            initial={{ opacity: 0, x: direction * slide }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * slide }}
            transition={{ duration: reduce ? 0 : 0.28, ease: easeIOS }}
            className="grid grid-cols-7 gap-y-0.5"
          >
            <LayoutGroup id={`${groupId}-${month.toISOString()}`}>
              {days.map((day) => {
                const iso = toISODate(day)
                const outside = !isSameMonth(day, month)
                const selected = iso === value
                const isToday = iso === today
                const off = disabled(iso)
                return (
                  <div key={iso} role="gridcell" className="flex justify-center">
                    <button
                      type="button"
                      data-date={iso}
                      tabIndex={iso === focused ? 0 : -1}
                      disabled={off}
                      aria-pressed={selected}
                      aria-current={isToday ? 'date' : undefined}
                      aria-label={capitalize(
                        format(day, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es }),
                      )}
                      onFocus={() => {
                        setFocused(iso)
                      }}
                      onClick={() => {
                        onSelect(iso)
                      }}
                      className={cn(
                        'relative flex aspect-square w-full max-w-10 cursor-pointer items-center justify-center rounded-full text-[15px] tabular transition-[color,background-color,transform] duration-200 ease-ios outline-none active:scale-90',
                        'focus-visible:shadow-[0_0_0_2px_var(--accent)]',
                        selected
                          ? 'font-semibold text-white'
                          : cn(
                              'hover:bg-fill-2',
                              isToday
                                ? 'font-semibold text-accent'
                                : outside
                                  ? 'text-label-3'
                                  : 'text-label',
                            ),
                        off && 'pointer-events-none opacity-30',
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId="calendar-selection"
                          className="absolute inset-0 rounded-full bg-accent shadow-[0_4px_12px_-4px_color-mix(in_oklab,var(--accent)_70%,transparent)]"
                          transition={reduce ? { duration: 0 } : springSnappy}
                        />
                      )}
                      <span className="relative">{format(day, 'd')}</span>
                    </button>
                  </div>
                )
              })}
            </LayoutGroup>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-separator px-1 pt-2">
        <button
          type="button"
          onClick={onClear}
          disabled={!value}
          className="h-8 cursor-pointer rounded-full px-3 text-[14px] font-medium text-label-2 transition-[background-color,color,opacity] duration-200 ease-ios hover:bg-fill-2 hover:text-label disabled:pointer-events-none disabled:opacity-0"
        >
          Borrar
        </button>
        <button
          type="button"
          onClick={() => {
            onSelect(clamp(today, min, max))
          }}
          className="h-8 cursor-pointer rounded-full px-3 text-[14px] font-semibold text-accent transition-[background-color,transform] duration-200 ease-ios hover:bg-accent/10 active:scale-95"
        >
          Hoy
        </button>
      </div>
    </div>
  )
}
