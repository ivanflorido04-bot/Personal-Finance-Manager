import { motion, type Transition, useReducedMotion } from 'motion/react'
import { type ComponentProps } from 'react'

import { cn } from '@/lib/cn'
import { easeIOS } from '@/lib/motion'

/** Separación vertical entre las líneas del icono, en px. */
const GAP = 5

const converge: Transition = { duration: 0.16, ease: easeIOS }
const settle: Transition = { type: 'spring', bounce: 0.28, visualDuration: 0.3 }
const instant: Transition = { duration: 0.12, ease: 'easeOut' }

/**
 * Transición en dos tiempos, como las de iOS:
 * al abrir, las líneas se juntan en el centro y después giran hasta formar la X;
 * al cerrar, la X se endereza y después las líneas se separan.
 */
function lineTransition(open: boolean, reduce: boolean): Transition {
  if (reduce) return instant
  return open
    ? { y: converge, rotate: { ...settle, delay: 0.1 } }
    : { rotate: converge, y: { ...settle, delay: 0.1 } }
}

function middleTransition(open: boolean, reduce: boolean): Transition {
  if (reduce) return instant
  return open
    ? { scaleX: converge, opacity: { duration: 0.1, delay: 0.04 } }
    : { scaleX: { ...settle, delay: 0.1 }, opacity: { duration: 0.12, delay: 0.1 } }
}

const lineClass =
  'absolute top-1/2 left-1/2 -mt-[0.875px] -ml-[9px] h-[1.75px] w-[18px] rounded-full bg-current'

interface MenuButtonProps extends ComponentProps<typeof motion.button> {
  open: boolean
  controls: string
}

/** Botón de menú: tres líneas que se transforman en una X. */
export function MenuButton({ open, controls, className, ...props }: MenuButtonProps) {
  const reduce = Boolean(useReducedMotion())
  const lines = lineTransition(open, reduce)

  return (
    <motion.button
      type="button"
      aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
      aria-expanded={open}
      aria-controls={controls}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      transition={{ type: 'spring', bounce: 0.3, visualDuration: 0.22 }}
      className={cn(
        'group relative flex size-10 cursor-pointer items-center justify-center rounded-full text-label outline-none select-none',
        'transition-[background-color,box-shadow,color] duration-300 ease-ios',
        'focus-visible:ring-2 focus-visible:ring-accent/60',
        // Cerrado flota sobre el contenido; abierto toma el fondo de la barra (opaco, para
        // que lo que se desliza por debajo durante la animación no asome a través de la X).
        open ? 'bg-bg shadow-none' : 'bg-surface shadow-card hover:shadow-card-hover',
        className,
      )}
      {...props}
    >
      {/* Respuesta al pasar el cursor: un velo suave que no compite con la forma del icono. */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-full bg-fill-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-active:bg-fill"
      />
      <span aria-hidden className="relative size-[18px]">
        <motion.span
          className={lineClass}
          initial={false}
          animate={open ? { y: 0, rotate: 45 } : { y: -GAP, rotate: 0 }}
          transition={lines}
        />
        <motion.span
          className={lineClass}
          initial={false}
          animate={open ? { scaleX: 0.2, opacity: 0 } : { scaleX: 1, opacity: 1 }}
          transition={middleTransition(open, reduce)}
        />
        <motion.span
          className={lineClass}
          initial={false}
          animate={open ? { y: 0, rotate: -45 } : { y: GAP, rotate: 0 }}
          transition={lines}
        />
      </span>
    </motion.button>
  )
}
