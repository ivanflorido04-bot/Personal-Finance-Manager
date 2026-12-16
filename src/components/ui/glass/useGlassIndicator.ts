import { animate, type MotionValue, useMotionValue, useReducedMotion } from 'motion/react'
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import { layoutOffset } from '@/lib/layoutOffset'
import { glassSettle, glassSlide } from '@/lib/motion'

import { type GlassRect } from './GlassCapsule'

/** Atributo que identifica cada opción a la que puede ir el cristal (su valor es la clave). */
export const GLASS_KEY_ATTR = 'data-glass-key'

/** En táctil, mantener pulsado este tiempo "levanta" el cristal para arrastrarlo. */
const LONG_PRESS_MS = 260
/** Con ratón, basta con mover el cursor esta distancia con el botón pulsado. */
const MOUSE_DRAG_THRESHOLD = 4
/** En táctil, si el dedo se mueve antes de completar la pulsación larga, no es un arrastre. */
const TOUCH_SLOP = 8
/** Con `touchDrag: 'immediate'`, distancia a partir de la cual se decide la dirección del gesto. */
const TOUCH_DIRECTION_SLOP = 10
/** Tras soltar el cristal, el clic que llegue en este tiempo se descarta (ms). */
const CLICK_SUPPRESS_MS = 500
/** Vibración al pasar sobre otra opción mientras se arrastra (ms). */
const HAPTIC_MS = 8

/**
 * Cómo se levanta el cristal con el dedo:
 * - `longPress`: manteniendo pulsado sobre la opción activa (no interfiere con el scroll).
 * - `immediate`: deslizando en horizontal desde la opción activa, sin esperar; un
 *   movimiento sobre todo vertical se deja al navegador (scroll). El contenedor debe
 *   llevar `touch-action: pan-y` para que el navegador no se quede el gesto horizontal.
 */
export type TouchDrag = 'longPress' | 'immediate'

interface GlassIndicatorOptions {
  /** Px que el cristal sobresale de la opción. */
  outset?: number
  /** Con esta función el cristal se puede arrastrar; recibe la opción donde se suelta. */
  onSelect?: (key: string) => void
  /** Cómo empieza el arrastre con el dedo. Por defecto, `longPress`. */
  touchDrag?: TouchDrag
  /** Vibración muy corta (si el dispositivo la admite) al cambiar de destino arrastrando. */
  haptics?: boolean
}

function vibrate() {
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(HAPTIC_MS)
  } catch {
    // Algunos navegadores lo bloquean sin una interacción previa: no es importante.
  }
}

interface Placed {
  key: string
  x: number
  y: number
  width: number
  height: number
}

interface Gesture {
  pointerId: number
  mouse: boolean
  startX: number
  startY: number
  originX: number
  originY: number
  element: HTMLElement
  active: boolean
  timer: ReturnType<typeof setTimeout> | undefined
  targets: Placed[]
  dropTarget: string
  cleanup: () => void
}

/** El destino cuyo centro queda más cerca del centro del cristal. */
function nearest(targets: Placed[], cx: number, cy: number) {
  let best: Placed | undefined
  let bestDistance = Infinity
  for (const target of targets) {
    const distance = Math.hypot(target.x + target.width / 2 - cx, target.y + target.height / 2 - cy)
    if (distance < bestDistance) {
      bestDistance = distance
      best = target
    }
  }
  return best
}

/**
 * Coloca un `GlassCapsule` sobre la opción activa de un contenedor y lo desliza con un
 * muelle (con un ligero rebote al llegar) cuando cambia. Cada opción lleva
 * `data-glass-key="<clave>"`; el contenedor, `position: relative`.
 *
 * Se mide con offsetLeft/offsetTop, así que no le afectan las animaciones de entrada.
 * Si cambia el tamaño (ventana, fuentes, contenido) se recoloca sin animar.
 *
 * Con `onSelect`, el cristal se puede agarrar (como el de la barra lateral): pulsar y
 * mover con el ratón sobre la opción activa lo levanta; con el dedo, según `touchDrag`
 * (pulsación larga, o deslizar en horizontal con `immediate`). Sigue al puntero y al
 * soltarlo elige la opción más cercana. Hay que repartir `dragProps` en el contenedor.
 */
export function useGlassIndicator<E extends HTMLElement = HTMLDivElement>(
  activeKey: string | null | undefined,
  { outset = 0, onSelect, touchDrag = 'longPress', haptics = false }: GlassIndicatorOptions = {},
) {
  const containerRef = useRef<E>(null)
  const reduceMotion = Boolean(useReducedMotion())
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const width = useMotionValue(0)
  const height = useMotionValue(0)
  const [found, setFound] = useState(false)
  const placed = useRef<Placed | null>(null)
  const [lifted, setLifted] = useState(false)
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const gesture = useRef<Gesture | null>(null)
  /** Hasta cuándo (performance.now) se descarta el clic que sigue a soltar el cristal. */
  const suppressClickUntil = useRef(0)

  const measure = useCallback(
    (el: HTMLElement): Placed | null => {
      const container = containerRef.current
      if (!container || !el.offsetWidth) return null
      const offset = layoutOffset(el, container)
      return {
        key: el.getAttribute(GLASS_KEY_ATTR) ?? '',
        x: offset.x - outset,
        y: offset.y - outset,
        width: el.offsetWidth + outset * 2,
        height: el.offsetHeight + outset * 2,
      }
    },
    [outset],
  )

  const place = useCallback(
    (key: string | null | undefined, instant = false) => {
      const container = containerRef.current
      const el =
        key && container
          ? Array.from(container.querySelectorAll<HTMLElement>(`[${GLASS_KEY_ATTR}]`)).find(
              (node) => node.getAttribute(GLASS_KEY_ATTR) === key,
            )
          : undefined
      const next = el ? measure(el) : null
      if (!next) {
        // Sin opción activa (o aún oculta): el cristal se desvanece y la próxima vez aparece en su sitio.
        placed.current = null
        setFound(false)
        return
      }
      const prev = placed.current
      if (
        prev?.key === next.key &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.width === next.width &&
        prev.height === next.height
      ) {
        return
      }
      // Solo se desliza al cambiar de opción; un cambio de layout lo recoloca al instante.
      const slide = !instant && !reduceMotion && prev !== null && prev.key !== next.key
      placed.current = next
      const pairs: [MotionValue<number>, number][] = [
        [x, next.x],
        [y, next.y],
        [width, next.width],
        [height, next.height],
      ]
      for (const [value, target] of pairs) {
        if (slide) void animate(value, target, glassSlide)
        else value.jump(target)
      }
      setFound(true)
    },
    [measure, reduceMotion, x, y, width, height],
  )

  // Tras cada render: la opción activa o la lista de opciones pueden haber cambiado.
  useLayoutEffect(() => {
    if (!gesture.current?.active) place(activeKey)
  })

  const latest = useRef({ activeKey, place })
  useLayoutEffect(() => {
    latest.current = { activeKey, place }
  })
  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (!gesture.current?.active) latest.current.place(latest.current.activeKey, true)
    })
    observer.observe(container)
    return () => {
      observer.disconnect()
    }
  }, [])

  // ---- Arrastre del cristal -------------------------------------------------------

  const endGesture = useCallback(() => {
    const current = gesture.current
    if (!current) return
    clearTimeout(current.timer)
    current.cleanup()
    gesture.current = null
  }, [])

  useEffect(() => endGesture, [endGesture])

  const lift = useCallback(() => {
    const current = gesture.current
    const container = containerRef.current
    if (!current || current.active || !container) return
    current.active = true
    current.originX = x.get()
    current.originY = y.get()
    current.targets = Array.from(container.querySelectorAll<HTMLElement>(`[${GLASS_KEY_ATTR}]`))
      .filter((el) => !(el as HTMLButtonElement).disabled)
      .map(measure)
      .filter((target): target is Placed => target !== null)
    try {
      current.element.setPointerCapture(current.pointerId)
    } catch {
      // El puntero ya no está activo: se siguen recibiendo los eventos de window.
    }
    document.body.style.userSelect = 'none'
    document.body.style.setProperty('-webkit-user-select', 'none')
    setLifted(true)
  }, [measure, x, y])

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!onSelect || event.button !== 0 || !activeKey || gesture.current) return
      const element = (event.target as Element).closest<HTMLElement>(`[${GLASS_KEY_ATTR}]`)
      if (element?.getAttribute(GLASS_KEY_ATTR) !== activeKey) return
      const origin = activeKey
      const mouse = event.pointerType === 'mouse'
      const immediate = !mouse && touchDrag === 'immediate'

      const onMove = (move: PointerEvent) => {
        const current = gesture.current
        if (current?.pointerId !== move.pointerId) return
        const dx = move.clientX - current.startX
        const dy = move.clientY - current.startY
        if (!current.active) {
          if (mouse) {
            if (Math.hypot(dx, dy) > MOUSE_DRAG_THRESHOLD) lift()
          } else if (immediate) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) <= TOUCH_DIRECTION_SLOP) return
            if (Math.abs(dy) >= Math.abs(dx)) {
              // Sobre todo vertical: es un scroll de la página, no un arrastre.
              endGesture()
              return
            }
            lift()
          } else if (Math.hypot(dx, dy) > TOUCH_SLOP) {
            // Se movió antes de la pulsación larga: es un toque o un desplazamiento normal.
            endGesture()
            return
          }
          if (!gesture.current?.active) return
        }
        move.preventDefault()
        const { targets } = current
        if (targets.length === 0) return
        // El cristal sigue al puntero sin salirse de la zona que ocupan las opciones.
        const minX = Math.min(...targets.map((t) => t.x))
        const minY = Math.min(...targets.map((t) => t.y))
        const maxX = Math.max(...targets.map((t) => t.x + t.width)) - width.get()
        const maxY = Math.max(...targets.map((t) => t.y + t.height)) - height.get()
        const nextX = Math.min(Math.max(current.originX + dx, minX), maxX)
        const nextY = Math.min(Math.max(current.originY + dy, minY), maxY)
        x.set(nextX)
        y.set(nextY)
        const target = nearest(targets, nextX + width.get() / 2, nextY + height.get() / 2)
        if (target && target.key !== current.dropTarget) {
          current.dropTarget = target.key
          setDropTarget(target.key)
          if (haptics && !current.mouse) vibrate()
          // Si las opciones no miden lo mismo, el cristal adopta el tamaño de la de debajo.
          if (reduceMotion) {
            width.jump(target.width)
            height.jump(target.height)
          } else {
            void animate(width, target.width, glassSettle)
            void animate(height, target.height, glassSettle)
          }
        }
      }

      const finish = (cancelled: boolean) => {
        const current = gesture.current
        if (!current) return
        const { active, dropTarget: target, targets } = current
        endGesture()
        if (!active) return
        setLifted(false)
        setDropTarget(null)
        // El clic que sigue a soltar no debe repetir la elección (en táctil puede llegar
        // algo después del pointerup, por eso se descarta durante un instante).
        suppressClickUntil.current = performance.now() + CLICK_SUPPRESS_MS
        const destination = cancelled ? origin : target
        const rect = targets.find((t) => t.key === destination)
        if (rect) {
          placed.current = rect
          const pairs: [MotionValue<number>, number][] = [
            [x, rect.x],
            [y, rect.y],
            [width, rect.width],
            [height, rect.height],
          ]
          for (const [value, to] of pairs) {
            if (reduceMotion) value.jump(to)
            else void animate(value, to, glassSettle)
          }
        }
        if (destination !== origin) onSelect(destination)
      }
      const onUp = (up: PointerEvent) => {
        if (up.pointerId === gesture.current?.pointerId) finish(false)
      }
      const onCancel = (cancel: PointerEvent) => {
        if (cancel.pointerId === gesture.current?.pointerId) finish(true)
      }

      window.addEventListener('pointermove', onMove, { passive: false })
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onCancel)
      gesture.current = {
        pointerId: event.pointerId,
        mouse,
        startX: event.clientX,
        startY: event.clientY,
        originX: x.get(),
        originY: y.get(),
        element,
        active: false,
        timer: mouse || immediate ? undefined : setTimeout(lift, LONG_PRESS_MS),
        targets: [],
        dropTarget: origin,
        cleanup: () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onCancel)
          document.body.style.userSelect = ''
          document.body.style.removeProperty('-webkit-user-select')
        },
      }
    },
    [activeKey, endGesture, haptics, height, lift, onSelect, reduceMotion, touchDrag, width, x, y],
  )

  const onClickCapture = useCallback((event: ReactMouseEvent) => {
    if (performance.now() > suppressClickUntil.current) return
    suppressClickUntil.current = 0
    event.preventDefault()
    event.stopPropagation()
  }, [])

  // Con el cristal levantado, una pulsación larga no debe abrir el menú contextual.
  const onContextMenu = useCallback((event: ReactMouseEvent) => {
    if (gesture.current) event.preventDefault()
  }, [])

  const values: GlassRect = { x, y, width, height }
  return {
    containerRef,
    values,
    visible: found,
    reduceMotion,
    lifted,
    /** Opción que quedaría elegida al soltar, mientras se arrastra. */
    dropTarget,
    dragProps: { onPointerDown, onClickCapture, onContextMenu },
  }
}
