import { format, isThisYear, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  type ComponentProps,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import { useEscapeWithin } from '@/hooks/useEscapeWithin'
import { cn } from '@/lib/cn'
import { formatShortDate } from '@/lib/dates'
import { easeIOS } from '@/lib/motion'
import { assignRef, observeNativeValue, setNativeValue } from '@/lib/nativeValue'

import { Calendar } from './Calendar'

/** Tiempo para ver la selección asentarse antes de cerrar el calendario. */
const CLOSE_DELAY_MS = 160

function formatLong(value: string) {
  const date = parseISO(value)
  if (Number.isNaN(date.getTime())) return value
  // Formato corto ("14 dic", "3 ene 2027"): cabe también en campos a media columna.
  return format(date, isThisYear(date) ? 'd MMM' : 'd MMM yyyy', { locale: es }).replace('.', '')
}

/** "Hoy", "Ayer" o "Mañana" cuando corresponde; si no, nada. */
function relativeLabel(value: string) {
  const short = formatShortDate(value)
  return ['Hoy', 'Ayer', 'Mañana'].includes(short) ? short : null
}

/** Separación entre el campo y el calendario, y margen mínimo con los bordes de la pantalla. */
const GAP = 8
const EDGE = 12
const POPOVER_MAX_WIDTH = 320

/**
 * Coloca el calendario flotante (position: fixed) debajo del campo, o encima si no cabe,
 * sin salirse de la pantalla. Dentro de una hoja el bloque contenedor del `fixed` es la
 * propia hoja (lleva transform), así que se mide su origen y se resta.
 */
function placePopover(popover: HTMLElement, anchor: HTMLElement, content: HTMLElement) {
  const viewport = window.visualViewport
  const vw = viewport?.width ?? window.innerWidth
  const vh = viewport?.height ?? window.innerHeight
  const rect = anchor.getBoundingClientRect()
  const width = Math.min(Math.max(rect.width, 300), POPOVER_MAX_WIDTH, vw - EDGE * 2)
  popover.style.width = `${String(width)}px`
  popover.style.left = '0px'
  popover.style.top = '0px'
  const origin = popover.getBoundingClientRect()
  const height = popover.offsetHeight

  const below = vh - rect.bottom - GAP - EDGE
  const above = rect.top - GAP - EDGE
  const down = below >= height || below >= above
  const top = Math.min(
    Math.max(down ? rect.bottom + GAP : rect.top - GAP - height, EDGE),
    vh - height - EDGE,
  )
  const left = Math.min(Math.max(rect.left, EDGE), vw - width - EDGE)

  popover.style.left = `${String(left - origin.left)}px`
  popover.style.top = `${String(top - origin.top)}px`
  content.style.transformOrigin = `${String(rect.left + rect.width / 2 - left)}px ${down ? '0' : '100%'}`
}

/**
 * Selector de fecha. Se usa a través de `<Input type="date" />`.
 *
 * Un `<input type="date">` oculto conserva el valor (yyyy-MM-dd) y recibe `register()`
 * de react-hook-form tal cual. El campo visible es un `<input>` de solo lectura con la
 * fecha legible; al pulsarlo abre un calendario flotante que se superpone al contenido
 * (no cambia el alto de la página ni desplaza nada).
 */
export function DateInput({
  id,
  className,
  disabled,
  min,
  max,
  placeholder = 'Elegir fecha',
  ref,
  'aria-invalid': ariaInvalid,
  'aria-describedby': describedBy,
  ...inputProps
}: ComponentProps<'input'>) {
  const nativeRef = useRef<HTMLInputElement | null>(null)
  const triggerRef = useRef<HTMLInputElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const reduce = Boolean(useReducedMotion())
  const panelId = useId()
  const relativeId = useId()

  const setRefs = useCallback(
    (el: HTMLInputElement | null) => {
      nativeRef.current = el
      assignRef(ref, el)
    },
    [ref],
  )

  // El valor visible sigue al input nativo (valores por defecto, setValue, reset…).
  useLayoutEffect(() => {
    const el = nativeRef.current
    if (!el) return
    return observeNativeValue(el, setValue)
  }, [])

  useEffect(
    () => () => {
      clearTimeout(closeTimer.current)
    },
    [],
  )

  const close = useCallback((focusTrigger = true) => {
    clearTimeout(closeTimer.current)
    setOpen(false)
    if (focusTrigger) triggerRef.current?.focus({ preventScroll: true })
  }, [])

  // Se cierra al tocar fuera, con Esc (el foco vuelve al campo) o al salir con el tabulador.
  useEscapeWithin(open, rootRef, close)
  useEffect(() => {
    const root = rootRef.current
    if (!open || !root) return
    const onPointerDown = (event: PointerEvent) => {
      if (!root.contains(event.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, close])

  // Posición del calendario: al abrir (antes de pintar) y al desplazar o redimensionar.
  useLayoutEffect(() => {
    if (!open) return
    const update = () => {
      const popover = popoverRef.current
      const anchor = anchorRef.current
      const content = contentRef.current
      if (popover && anchor && content) placePopover(popover, anchor, content)
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    window.visualViewport?.addEventListener('resize', update)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
      window.visualViewport?.removeEventListener('resize', update)
    }
  }, [open])

  const commit = (next: string) => {
    const el = nativeRef.current
    if (el && el.value !== next) setNativeValue(el, next)
  }

  const relative = value ? relativeLabel(value) : null
  const formatted = value ? formatLong(value) : ''

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(event) => {
        if (open && !rootRef.current?.contains(event.relatedTarget)) close(false)
      }}
    >
      <input
        {...inputProps}
        ref={setRefs}
        type="date"
        min={min}
        max={max}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        // Si react-hook-form enfoca el campo por un error, el foco va al campo visible.
        onFocus={() => triggerRef.current?.focus()}
      />
      <div
        ref={anchorRef}
        data-open={open ? '' : undefined}
        data-filled={value ? '' : undefined}
        className={cn('relative h-12 w-full field rounded-[14px]', className)}
      >
        <CalendarDays
          className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 field-icon"
          strokeWidth={1.9}
        />
        <input
          ref={triggerRef}
          id={id}
          type="text"
          readOnly
          role="combobox"
          disabled={disabled}
          value={formatted}
          placeholder={placeholder}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-invalid={ariaInvalid}
          aria-describedby={[relative ? relativeId : undefined, describedBy]
            .filter(Boolean)
            .join(' ')}
          onClick={() => {
            if (open) close()
            else setOpen(true)
          }}
          onKeyDown={(event) => {
            if (!open && ['ArrowDown', 'Enter', ' '].includes(event.key)) {
              event.preventDefault()
              setOpen(true)
            }
          }}
          className={cn(
            'absolute inset-0 size-full cursor-pointer truncate rounded-[inherit] bg-transparent pl-[46px] text-[16px] text-label caret-transparent outline-none select-none',
            'placeholder:text-label-3 disabled:cursor-not-allowed',
            relative ? 'pr-[104px]' : 'pr-10',
          )}
        />
        <AnimatePresence initial={false}>
          {relative && (
            <motion.span
              key={relative}
              id={relativeId}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: reduce ? 0 : 0.2, ease: easeIOS }}
              className="pointer-events-none absolute top-1/2 right-10 -mt-[11px] rounded-full bg-accent/10 px-2 py-0.5 text-[12px] font-semibold text-accent"
            >
              {relative}
            </motion.span>
          )}
        </AnimatePresence>
        <ChevronDown
          className={cn(
            'pointer-events-none absolute top-1/2 right-3.5 -mt-2 size-4 field-icon',
            open && 'rotate-180',
          )}
          strokeWidth={2.2}
        />
      </div>

      <AnimatePresence initial={false}>
        {open && (
          // Flotante: position fixed, no ocupa sitio en el flujo. Se coloca en placePopover.
          <div ref={popoverRef} className="fixed z-40">
            <motion.div
              ref={contentRef}
              id={panelId}
              role="dialog"
              aria-label="Elegir fecha"
              initial={{ opacity: 0, scale: reduce ? 1 : 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                scale: reduce ? 1 : 0.96,
                transition: { duration: reduce ? 0 : 0.16, ease: easeIOS },
              }}
              transition={
                reduce
                  ? { duration: 0 }
                  : {
                      scale: { type: 'spring', bounce: 0.18, visualDuration: 0.3 },
                      opacity: { duration: 0.18, ease: easeIOS },
                    }
              }
            >
              <Calendar
                value={value}
                min={typeof min === 'string' ? min : undefined}
                max={typeof max === 'string' ? max : undefined}
                onSelect={(next) => {
                  commit(next)
                  clearTimeout(closeTimer.current)
                  if (reduce) close()
                  else closeTimer.current = setTimeout(close, CLOSE_DELAY_MS)
                }}
                onClear={() => {
                  commit('')
                  close()
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
