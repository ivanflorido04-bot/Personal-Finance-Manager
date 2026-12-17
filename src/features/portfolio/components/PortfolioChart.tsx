import { useMemo, useRef, useState, type PointerEvent } from 'react'

import { SegmentedControl } from '@/components/ui'
import { formatShortDate, type ISODate } from '@/lib/dates'

import { type Period, type ValuePoint } from '@/lib/portfolio'

const W = 1000
const H = 260
const PAD_TOP = 14
const PAD_BOTTOM = 8

const toTime = (d: ISODate) => Date.parse(`${d}T00:00:00Z`)

interface PortfolioChartProps {
  points: readonly ValuePoint[]
  period: Period
  onPeriodChange: (period: Period) => void
  /** Punto bajo el cursor (o null al salir). */
  onHover: (point: ValuePoint | null) => void
  label: string
}

/**
 * Gráfica grande y limpia, como la de Bolsa: al pasar el cursor (o el dedo) se marca
 * el punto más cercano y la cifra grande de arriba muestra ese día.
 */
export function PortfolioChart({
  points,
  period,
  onPeriodChange,
  onHover,
  label,
}: PortfolioChartProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)

  const geo = useMemo(() => {
    if (points.length === 0) return null
    const first = points[0]
    const last = points.at(-1)
    if (!first || !last) return null
    const t0 = toTime(first.date)
    const t1 = Math.max(toTime(last.date), t0 + 1)
    const values = points.map((p) => p.value)
    const min = Math.min(...values) * 0.97
    const max = Math.max(...values) * 1.01 || 1
    const range = max - min || 1
    const xy = points.map((p) => ({
      x: points.length === 1 ? W : ((toTime(p.date) - t0) / (t1 - t0)) * W,
      y: PAD_TOP + (1 - (p.value - min) / range) * (H - PAD_TOP - PAD_BOTTOM),
    }))
    if (xy.length === 1 && xy[0]) xy.unshift({ x: 0, y: xy[0].y })
    const line = xy.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    const up = last.value >= last.cost
    return { xy, line, area: `${line} L${W} ${H} L0 ${H} Z`, up, first, last }
  }, [points])

  const color = geo?.up === false ? 'var(--red)' : 'var(--green)'

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = ref.current?.getBoundingClientRect()
    if (!box || !geo || points.length < 2) return
    const x = ((event.clientX - box.left) / box.width) * W
    const offset = geo.xy.length - points.length
    let best = 0
    points.forEach((_, i) => {
      const a = geo.xy[i + offset]
      const b = geo.xy[best + offset]
      if (a && b && Math.abs(a.x - x) < Math.abs(b.x - x)) best = i
    })
    if (best !== hover) {
      setHover(best)
      onHover(points[best] ?? null)
    }
  }

  const leave = () => {
    setHover(null)
    onHover(null)
  }

  const dot = hover !== null && geo ? geo.xy[hover + geo.xy.length - points.length] : undefined

  return (
    <div>
      <div
        ref={ref}
        role="img"
        aria-label={label}
        className="relative h-[200px] touch-pan-y select-none md:h-[260px]"
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={leave}
        onPointerCancel={leave}
      >
        {geo ? (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="size-full overflow-visible"
            aria-hidden
          >
            <defs>
              <linearGradient id="portfolio-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.16} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path
              d={`M0 ${H - 0.5}H${W}`}
              stroke="var(--separator)"
              vectorEffect="non-scaling-stroke"
            />
            <path d={geo.area} fill="url(#portfolio-fill)" />
            <path
              d={geo.line}
              fill="none"
              stroke={color}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ) : (
          <div className="flex h-full items-center justify-center text-footnote text-label-3">
            Sin datos en este periodo
          </div>
        )}
        {dot && (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-px bg-label/20"
              style={{ left: `${(dot.x / W) * 100}%` }}
            />
            <span
              aria-hidden
              className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-[3px] ring-surface"
              style={{
                left: `${(dot.x / W) * 100}%`,
                top: `${(dot.y / H) * 100}%`,
                background: color,
              }}
            />
          </>
        )}
      </div>
      {geo && (
        <div className="mt-2 flex justify-between text-[12px] text-label-3">
          <span>{formatShortDate(geo.first.date)}</span>
          <span>{formatShortDate(geo.last.date)}</span>
        </div>
      )}
      <SegmentedControl<Period>
        label="Periodo"
        value={period}
        onChange={onPeriodChange}
        className="mx-auto mt-5 max-w-[320px]"
        options={[
          { value: '1M', label: '1M' },
          { value: '6M', label: '6M' },
          { value: '1A', label: '1A' },
          { value: 'Todo', label: 'Todo' },
        ]}
      />
    </div>
  )
}
