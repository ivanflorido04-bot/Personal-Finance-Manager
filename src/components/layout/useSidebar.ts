import {
  type FocusEvent as ReactFocusEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useLocation } from 'react-router'

import { useMediaQuery } from '@/hooks/useMediaQuery'

/** Dispositivos con ratón o trackpad: allí la barra se muestra y se oculta sola. */
const HOVER_QUERY = '(hover: hover) and (pointer: fine)'
/** Espera antes de ocultarla, para que un movimiento brusco del cursor no la cierre. */
const HIDE_DELAY_MS = 380
/** Tiempo que el cursor debe quedarse en el borde para abrirla (evita aperturas accidentales). */
const REVEAL_DELAY_MS = 70
/** Tras cerrarla a mano, el borde no la reabre hasta que el cursor se aleje esta distancia. */
const REARM_DISTANCE_PX = 320

const isMouse = (event: ReactPointerEvent) => event.pointerType !== 'touch'

function isPointOver(el: Element | null, x: number, y: number) {
  if (!el) return false
  const r = el.getBoundingClientRect()
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
}

/**
 * Estado de la barra lateral y reglas de apertura/cierre.
 *
 * - Con ratón: se abre al acercar el cursor al borde izquierdo o con el botón, y se
 *   oculta (con un pequeño retraso) cuando el cursor sale de la barra y del botón.
 *   Nunca se cierra mientras se mantiene pulsado un elemento o se navega con teclado dentro.
 * - En pantallas táctiles solo la abre y cierra el botón (o tocar fuera, o elegir una sección).
 */
export function useSidebar() {
  const autoHide = useMediaQuery(HOVER_QUERY)
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  // Pantalla táctil: al cambiar de sección, la barra se cierra.
  const [lastPathname, setLastPathname] = useState(pathname)
  if (pathname !== lastPathname) {
    setLastPathname(pathname)
    if (!autoHide) setOpen(false)
  }

  const panelRef = useRef<HTMLElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const inside = useRef({ panel: false, button: false, pressing: false })
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const revealTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const edgeArmed = useRef(true)

  const clearTimers = useCallback(() => {
    clearTimeout(hideTimer.current)
    clearTimeout(revealTimer.current)
  }, [])

  /** El foco de teclado está dentro de la barra (un clic con ratón no cuenta). */
  const keyboardFocusInside = useCallback(() => {
    const active = document.activeElement
    return Boolean(active && panelRef.current?.contains(active) && active.matches(':focus-visible'))
  }, [])

  const scheduleHide = useCallback(() => {
    if (!autoHide) return
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => {
      const { panel, button, pressing } = inside.current
      if (!panel && !button && !pressing && !keyboardFocusInside()) setOpen(false)
    }, HIDE_DELAY_MS)
  }, [autoHide, keyboardFocusInside])

  const close = useCallback(
    ({ manual = false }: { manual?: boolean } = {}) => {
      clearTimers()
      if (manual) edgeArmed.current = false
      // Si el foco estaba dentro (o se perdió al tocar el fondo), vuelve al botón para no
      // dejarlo en un elemento oculto.
      const active = document.activeElement
      if (active === document.body || panelRef.current?.contains(active)) {
        buttonRef.current?.focus({ preventScroll: true })
      }
      setOpen(false)
    },
    [clearTimers],
  )

  const toggle = useCallback(() => {
    if (open) {
      close({ manual: true })
    } else {
      clearTimers()
      setOpen(true)
    }
  }, [open, close, clearTimers])

  // Esc cierra; en táctil, además, el fondo no se desplaza con la barra abierta.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) close({ manual: true })
    }
    window.addEventListener('keydown', onKeyDown)
    const root = document.documentElement
    const previousOverflow = root.style.overflow
    if (!autoHide) root.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      root.style.overflow = previousOverflow
    }
  }, [open, autoHide, close])

  // En táctil, al abrir, el foco entra en la barra (lectores de pantalla y teclado externo).
  useEffect(() => {
    if (open && !autoHide) panelRef.current?.focus({ preventScroll: true })
  }, [open, autoHide])

  // Tras cerrarla a mano con el cursor cerca del borde, no se reabre hasta que se aleje.
  useEffect(() => {
    if (!autoHide) return
    const onPointerMove = (event: PointerEvent) => {
      if (!edgeArmed.current && event.clientX > REARM_DISTANCE_PX) edgeArmed.current = true
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [autoHide])

  useEffect(() => clearTimers, [clearTimers])

  const panelProps = {
    ref: panelRef,
    onPointerEnter: (event: ReactPointerEvent) => {
      if (!isMouse(event)) return
      inside.current.panel = true
      clearTimeout(hideTimer.current)
    },
    onPointerLeave: (event: ReactPointerEvent) => {
      if (!isMouse(event)) return
      inside.current.panel = false
      scheduleHide()
    },
    onPointerDown: (event: ReactPointerEvent) => {
      if (!isMouse(event)) return
      // Mientras se mantiene pulsado (aunque se arrastre fuera) no se cierra.
      // Arrastrar un enlace cancela los eventos de puntero: entonces termina con `dragend`.
      inside.current.pressing = true
      const locate = (x: number, y: number) => {
        inside.current.panel = isPointOver(panelRef.current, x, y)
        inside.current.button = isPointOver(buttonRef.current, x, y)
        if (inside.current.panel || inside.current.button) clearTimeout(hideTimer.current)
        else scheduleHide()
      }
      const finish = () => {
        window.removeEventListener('pointerup', onPointerUp)
        window.removeEventListener('pointercancel', onPointerCancel)
        window.removeEventListener('dragend', onDragEnd)
        inside.current.pressing = false
      }
      const onPointerUp = (end: PointerEvent) => {
        finish()
        locate(end.clientX, end.clientY)
      }
      // Cancelado por un arrastre: se espera a que el arrastre termine.
      const onPointerCancel = () => {
        window.removeEventListener('pointerup', onPointerUp)
      }
      const onDragEnd = () => {
        finish()
        // Las coordenadas de `dragend` no son fiables en todos los navegadores: se
        // supone fuera y el siguiente movimiento del cursor confirma dónde está.
        locate(-1, -1)
        window.addEventListener(
          'pointermove',
          (move) => {
            locate(move.clientX, move.clientY)
          },
          { once: true },
        )
      }
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointercancel', onPointerCancel)
      window.addEventListener('dragend', onDragEnd)
    },
    onBlur: (event: ReactFocusEvent) => {
      const next = event.relatedTarget
      if (!(next instanceof Node && panelRef.current?.contains(next))) scheduleHide()
    },
  }

  const buttonProps = {
    ref: buttonRef,
    onClick: toggle,
    onPointerEnter: (event: ReactPointerEvent) => {
      if (!isMouse(event)) return
      inside.current.button = true
      clearTimeout(hideTimer.current)
    },
    onPointerLeave: (event: ReactPointerEvent) => {
      if (!isMouse(event)) return
      inside.current.button = false
      scheduleHide()
    },
  }

  const edgeProps = {
    onPointerEnter: (event: ReactPointerEvent) => {
      if (!isMouse(event) || !edgeArmed.current) return
      clearTimeout(revealTimer.current)
      revealTimer.current = setTimeout(() => {
        setOpen(true)
      }, REVEAL_DELAY_MS)
    },
    onPointerLeave: () => {
      clearTimeout(revealTimer.current)
    },
  }

  return { open, autoHide, close, panelProps, buttonProps, edgeProps }
}
