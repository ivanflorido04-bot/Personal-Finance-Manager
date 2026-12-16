import { type ReactNode } from 'react'

import { cn } from '@/lib/cn'
import { type ColorKey } from '@/types/models'

interface ProgressRingProps {
  value: number
  color: ColorKey
  size?: number
  stroke?: number
  children?: ReactNode
  label?: string
}

export function ProgressRing({
  value,
  color,
  size = 64,
  stroke = 7,
  children,
  label,
}: ProgressRingProps) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(1, Math.max(0, value))

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      aria-label={label}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          style={{ stroke: `color-mix(in oklab, var(--${color}) 14%, transparent)` }}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          className="animate-[ring-in_1100ms_var(--ease-out-soft)] transition-[stroke-dashoffset] duration-700 ease-ios"
          style={{ stroke: `var(--${color})`, ['--ring-from' as string]: circumference }}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex items-center justify-center">{children}</div>
      )}
    </div>
  )
}

interface ProgressBarProps {
  value: number
  color: ColorKey
  className?: string
  label?: string
}

export function ProgressBar({ value, color, className, label }: ProgressBarProps) {
  const clamped = Math.min(1, Math.max(0, value))
  return (
    <div
      className={cn('h-1.5 overflow-hidden rounded-full', className)}
      style={{ background: `color-mix(in oklab, var(--${color}) 13%, transparent)` }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      aria-label={label}
    >
      <div
        className="h-full origin-left animate-[bar-in_1000ms_var(--ease-out-soft)] rounded-full transition-[width] duration-700 ease-ios"
        style={{ width: `${clamped * 100}%`, background: `var(--${color})` }}
      />
    </div>
  )
}
