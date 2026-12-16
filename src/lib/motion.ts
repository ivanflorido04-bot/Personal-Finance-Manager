import { stagger, type Transition, type Variants } from 'motion/react'

/**
 * Lenguaje de movimiento de la app. Todas las animaciones salen de aquí
 * para que tengan el mismo carácter: rápidas al empezar, suaves al llegar.
 */
export const easeIOS = [0.32, 0.72, 0, 1] as const
export const easeOutSoft = [0.22, 1, 0.36, 1] as const

export const durations = { fast: 0.18, base: 0.32, slow: 0.55, number: 0.9 } as const

/** Muelle para indicadores que se desplazan (pestaña activa, segmentos). */
export const springSnappy: Transition = { type: 'spring', bounce: 0.18, duration: 0.45 }

/** Muelle para elementos que aparecen (toasts, chips). */
export const springSoft: Transition = { type: 'spring', bounce: 0.22, duration: 0.55 }

export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { delayChildren: stagger(0.055, { startDelay: 0.02 }) } },
}

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: durations.slow, ease: easeOutSoft } },
}

/**
 * Barra lateral: abre con un muelle sin rebote (no deja hueco en el borde) y
 * cierra algo más rápido, como los paneles de iOS.
 */
export const sidebarOpen: Transition = { type: 'spring', bounce: 0, visualDuration: 0.38 }
export const sidebarClose: Transition = { type: 'spring', bounce: 0, visualDuration: 0.26 }

/**
 * Indicador de cristal: se desliza con aceleración y frenada naturales y llega
 * con un leve rebote. Al soltarlo tras arrastrarlo, el asentamiento es algo más vivo.
 */
export const glassSlide: Transition = { type: 'spring', bounce: 0.17, visualDuration: 0.46 }
export const glassSettle: Transition = { type: 'spring', bounce: 0.28, visualDuration: 0.38 }
