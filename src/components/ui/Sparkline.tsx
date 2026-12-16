import { motion, useReducedMotion } from 'motion/react'
import { useId } from 'react'

import { cn } from '@/lib/cn'
import { easeOutSoft } from '@/lib/motion'

interface SparklineProps {
  values: readonly number[]
  /** Color CSS de la línea (por defecto, el acento). */
  color?: string
  className?: string
  label: string
}

const W = 100
const H = 40
const PAD = 3

/** Mini gráfica de línea sin ejes que se dibuja al aparecer. */
export function Sparkline({ values, color = 'var(--accent)', className, label }: SparklineProps) {
  const id = useId()
  const reduceMotion = useReducedMotion()
  if (values.length < 2) return null

  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values.map((v, i) => ({
    x: (i / (values.length - 1)) * W,
    y: PAD + (1 - (v - min) / range) * (H - PAD * 2),
  }))

  // Curva suave (Catmull-Rom → Bézier) para que no parezca una línea quebrada.
  let line = `M ${points[0]?.x ?? 0} ${points[0]?.y ?? 0}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    if (!p0 || !p1 || !p2 || !p3) continue
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    line += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  const area = `${line} L ${W} ${H} L 0 ${H} Z`
  const last = points.at(-1)

  return (
    <div className={cn('relative', className)} role="img" aria-label={label}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="size-full overflow-visible"
      >
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.16} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <motion.path
          d={area}
          fill={`url(#${id}-fill)`}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5, ease: easeOutSoft }}
        />
        <motion.path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, delay: 0.15, ease: easeOutSoft }}
        />
      </svg>
      {last && (
        <motion.span
          aria-hidden
          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-[3px] ring-surface"
          style={{ left: `${last.x}%`, top: `${(last.y / H) * 100}%`, background: color }}
          initial={reduceMotion ? false : { opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', bounce: 0.4, duration: 0.5, delay: 1.1 }}
        />
      )}
    </div>
  )
}
