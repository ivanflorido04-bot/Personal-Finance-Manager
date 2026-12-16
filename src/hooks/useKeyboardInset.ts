import { useEffect, useState } from 'react'

/**
 * Altura (px) que ocupa el teclado en pantalla y alto visible que queda, medidos con
 * `visualViewport`. En iOS Safari
 * el teclado no reduce el layout: lo que esté pegado abajo (las hojas) quedaría detrás.
 * Con `enabled` en falso no escucha nada (teclado 0).
 */
export function useKeyboardInset(enabled = true) {
  const [state, setState] = useState({ inset: 0, visibleHeight: 0 })

  useEffect(() => {
    const viewport = typeof window === 'undefined' ? undefined : window.visualViewport
    if (!enabled || !viewport) return
    const update = () => {
      const next = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      // Por debajo de esto son barras del navegador que aparecen y desaparecen, no un teclado.
      setState(
        next > 80
          ? { inset: Math.round(next), visibleHeight: Math.round(viewport.height) }
          : { inset: 0, visibleHeight: 0 },
      )
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      setState({ inset: 0, visibleHeight: 0 })
    }
  }, [enabled])

  return state
}
