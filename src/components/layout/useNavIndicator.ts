import { animate, type MotionValue, useMotionValue } from 'motion/react'
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import { type GlassRect } from '@/components/ui/glass/GlassCapsule'
import { layoutOffset } from '@/lib/layoutOffset'
import { glassSettle, glassSlide } from '@/lib/motion'

/** Atributo que marca cada destino de la navegación (su valor es la ruta). */
export const NAV_TARGET_ATTR = 'data-nav-to'

/** En táctil, mantener pulsado este tiempo "levanta" el cristal para arrastrarlo. */
const LONG_PRESS_MS = 260
/** Con ratón, basta con mover el cursor esta distancia con el botón pulsado. */
const MOUSE_DRAG_THRESHOLD = 4
/** En táctil, si el dedo se mueve antes de completar la pulsación larga, no es un arrastre. */
const TOUCH_SLOP = 8

interface Rect {
  x: number
  y: number
  width: number
  height: number
}

interface Target extends Rect {
  to: string
}

interface Gesture {
  pointerId: number
  mouse: boolean
  startX: number
  startY: number
  originY: number
  element: HTMLElement
  active: boolean
  timer: ReturnType<typeof setTimeout> | undefined
  targets: Target[]
  dropTarget: string
  cleanup: () => void
}

export type NavIndicatorValues = GlassRect

/**
 * Posición del indicador de la navegación y su arrastre.
 *
 * - Se mide cada destino con offsetTop/offsetLeft (no le afectan las animaciones
 *   de entrada de los elementos) y el indicador se desliza con un muelle.
 * - Mantener pulsado (táctil) o pulsar y mover (ratón) sobre la sección activa
 *   levanta el cristal; al soltarlo selecciona la sección más cercana.
 */
export function useNavIndicator({
  activeTo,
  reduceMotion,
  onSelect,
}: {
  activeTo: string | null
  reduceMotion: boolean
  onSelect: (to: string) => void
}) {
  const navRef = useRef<HTMLElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const width = useMotionValue(0)
  const height = useMotionValue(0)
  const [measured, setMeasured] = useState(false)
  const [lifted, setLifted] = useState(false)
  const [dropTarget, setDropTarget] = useState<string | null>(null)

  const hasPosition = useRef(false)
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)

  const targets = useCallback((): Target[] => {
    const nav = navRef.current
    if (!nav) return []
    return Array.from(nav.querySelectorAll<HTMLElement>(`[${NAV_TARGET_ATTR}]`)).map((el) => ({
      to: el.getAttribute(NAV_TARGET_ATTR) ?? '',
      ...layoutOffset(el, nav),
      width: el.offsetWidth,
      height: el.offsetHeight,
    }))
  }, [])

  const moveTo = useCallback(
    (to: string, { instant = false, transition = glassSlide } = {}) => {
      const rect = targets().find((target) => target.to === to)
      if (!rect || rect.width === 0) return
      const values: [MotionValue<number>, number][] = [
        [x, rect.x],
        [y, rect.y],
        [width, rect.width],
        [height, rect.height],
      ]
      if (instant || reduceMotion || !hasPosition.current) {
        for (const [value, target] of values) value.jump(target)
        hasPosition.current = true
        setMeasured(true)
        return
      }
      for (const [value, target] of values) {
        void animate(value, target, transition)
      }
    },
    [targets, reduceMotion, x, y, width, height],
  )

  // Al cambiar de sección (por clic, por la barra de pestañas o con atrás/adelante).
  useLayoutEffect(() => {
    if (activeTo && !gesture.current?.active) moveTo(activeTo)
  }, [activeTo, moveTo])

  // Si cambia el tamaño (ventana, fuente cargada…), se recoloca sin animar. El observador
  // se crea una sola vez: recrearlo en cada cambio de sección dispararía su aviso inicial
  // y cortaría la animación del deslizamiento.
  const latest = useRef({ activeTo, moveTo })
  useLayoutEffect(() => {
    latest.current = { activeTo, moveTo }
  })
  useEffect(() => {
    const nav = navRef.current
    if (!nav || typeof ResizeObserver === 'undefined') return
    let lastSize = ''
    const observer = new ResizeObserver(([entry]) => {
      const size = entry ? `${entry.contentRect.width}x${entry.contentRect.height}` : ''
      if (size === lastSize) return
      lastSize = size
      const { activeTo: current, moveTo: move } = latest.current
      if (current && !gesture.current?.active) move(current, { instant: true })
    })
    observer.observe(nav)
    return () => {
      observer.disconnect()
    }
  }, [])

  const endGesture = useCallback(() => {
    const current = gesture.current
    if (!current) return
    clearTimeout(current.timer)
    current.cleanup()
    gesture.current = null
  }, [])

  useEffect(() => endGesture, [endGesture])

  const nearest = (list: Target[], centerY: number) => {
    let best = list[0]
    for (const target of list) {
      if (
        !best ||
        Math.abs(target.y + target.height / 2 - centerY) <
          Math.abs(best.y + best.height / 2 - centerY)
      ) {
        best = target
      }
    }
    return best
  }

  const lift = useCallback(() => {
    const current = gesture.current
    if (!current || current.active) return
    current.active = true
    y.stop()
    current.originY = y.get()
    current.targets = targets()
    try {
      current.element.setPointerCapture(current.pointerId)
    } catch {
      // El puntero ya no está activo: no pasa nada, se siguen recibiendo eventos de window.
    }
    document.body.style.userSelect = 'none'
    setLifted(true)
  }, [targets, y])

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0 || !activeTo || gesture.current) return
      const element = (event.target as Element).closest<HTMLElement>(`[${NAV_TARGET_ATTR}]`)
      if (element?.getAttribute(NAV_TARGET_ATTR) !== activeTo) return

      const mouse = event.pointerType === 'mouse'
      const onMove = (move: PointerEvent) => {
        const current = gesture.current
        if (current?.pointerId !== move.pointerId) return
        const dx = move.clientX - current.startX
        const dy = move.clientY - current.startY
        if (!current.active) {
          if (mouse && Math.abs(dy) > MOUSE_DRAG_THRESHOLD) {
            lift()
          } else if (!mouse && Math.hypot(dx, dy) > TOUCH_SLOP) {
            // Se movió antes de la pulsación larga: es un toque o un desplazamiento normal.
            endGesture()
            return
          }
          if (!gesture.current?.active) return
        }
        move.preventDefault()
        const first = current.targets[0]
        const last = current.targets.at(-1)
        if (!first || !last) return
        const nextY = Math.min(Math.max(current.originY + dy, first.y), last.y)
        y.set(nextY)
        const target = nearest(current.targets, nextY + height.get() / 2)
        if (target && target.to !== current.dropTarget) {
          current.dropTarget = target.to
          setDropTarget(target.to)
        }
      }
      const finish = (cancelled: boolean) => {
        const current = gesture.current
        if (!current) return
        const { active, dropTarget: target } = current
        endGesture()
        if (!active) return
        document.body.style.userSelect = ''
        setLifted(false)
        setDropTarget(null)
        // El clic que sigue a soltar el puntero no debe volver a la sección de origen.
        suppressClick.current = true
        setTimeout(() => {
          suppressClick.current = false
        }, 0)
        const destination = cancelled ? activeTo : target
        moveTo(destination, { transition: glassSettle })
        if (destination !== activeTo) onSelect(destination)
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
        originY: y.get(),
        element,
        active: false,
        timer: mouse ? undefined : setTimeout(lift, LONG_PRESS_MS),
        targets: [],
        dropTarget: activeTo,
        cleanup: () => {
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
          window.removeEventListener('pointercancel', onCancel)
          document.body.style.userSelect = ''
        },
      }
    },
    [activeTo, endGesture, height, lift, moveTo, onSelect, y],
  )

  const onClickCapture = useCallback((event: ReactMouseEvent) => {
    if (!suppressClick.current) return
    suppressClick.current = false
    event.preventDefault()
    event.stopPropagation()
  }, [])

  // Con el cristal levantado, una pulsación larga no debe abrir el menú contextual.
  const onContextMenu = useCallback((event: ReactMouseEvent) => {
    if (gesture.current) event.preventDefault()
  }, [])

  return {
    values: { x, y, width, height } satisfies NavIndicatorValues,
    measured,
    lifted,
    dropTarget,
    navProps: { ref: navRef, onPointerDown, onClickCapture, onContextMenu },
  }
}
