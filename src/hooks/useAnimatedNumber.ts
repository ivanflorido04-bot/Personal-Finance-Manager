import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { durations, easeOutSoft } from '@/lib/motion'

/**
 * Devuelve un número que se desplaza suavemente hasta `value`.
 * La primera vez cuenta desde `from`; después, desde el valor anterior.
 * Con "reducir movimiento" activado devuelve el valor tal cual.
 */
export function useAnimatedNumber(value: number, { from = 0 }: { from?: number } = {}) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState(from)
  const current = useRef(from)

  useEffect(() => {
    if (reduceMotion) {
      current.current = value
      return
    }
    const controls = animate(current.current, value, {
      duration: durations.number,
      ease: easeOutSoft,
      onUpdate: (latest) => {
        current.current = latest
        setDisplay(Math.round(latest))
      },
    })
    return () => {
      controls.stop()
    }
  }, [value, reduceMotion])

  return reduceMotion ? value : display
}
