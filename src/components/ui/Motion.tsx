import { motion, useReducedMotion } from 'motion/react'
import { type ComponentProps } from 'react'

import { staggerContainer, staggerItem } from '@/lib/motion'

type DivProps = Omit<
  ComponentProps<'div'>,
  'onAnimationStart' | 'onDrag' | 'onDragEnd' | 'onDragStart' | 'onDragOver'
>

/** Contenedor que hace aparecer a sus `StaggerItem` uno tras otro. */
export function Stagger({ className, children, ...props }: DivProps) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      variants={staggerContainer}
      initial={reduceMotion ? false : 'hidden'}
      animate="show"
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  )
}

/** Bloque que entra con un pequeño desplazamiento hacia arriba. Va dentro de `Stagger`. */
export function StaggerItem({
  as = 'div',
  className,
  children,
  ...props
}: DivProps & { as?: 'div' | 'section' }) {
  const Component = as === 'section' ? motion.section : motion.div
  return (
    <Component variants={staggerItem} className={className} {...props}>
      {children}
    </Component>
  )
}
