import { type RefObject, useEffect, useRef } from 'react'

/**
 * Esc dentro de un panel abierto (calendario, lista desplegable) lo cierra a él,
 * no a la hoja que lo contiene. Las hojas escuchan Esc en `document` durante la
 * captura, así que aquí se intercepta antes: en `window`, también en captura.
 */
export function useEscapeWithin(
  active: boolean,
  rootRef: RefObject<HTMLElement | null>,
  onEscape: () => void,
) {
  const callback = useRef(onEscape)
  useEffect(() => {
    callback.current = onEscape
  })

  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (!(event.target instanceof Node) || !rootRef.current?.contains(event.target)) return
      event.preventDefault()
      event.stopPropagation()
      callback.current()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [active, rootRef])
}
