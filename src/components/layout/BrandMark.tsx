import { useId } from 'react'

import { cn } from '@/lib/cn'

/** Las tres piezas de la «V» de Velto (coordenadas del logo original). */
const VELTO_PATHS = [
  'M94 151H129L196 245H162Z',
  'M181 166L216 141V211L199 228L181 205Z',
  'M229 128L263 102V175L229 204Z',
] as const

/** El símbolo de Velto, sin fondo. Hereda el tamaño de quien lo usa. */
export function VeltoMark({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="88 83 180 180" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0.15" y1="1" x2="0.85" y2="0">
          <stop offset="0" stopColor="#8e8e93" />
          <stop offset="0.55" stopColor="#e9e9ec" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      {VELTO_PATHS.map((d) => (
        <path
          key={d}
          d={d}
          fill={`url(#${id})`}
          stroke={`url(#${id})`}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

/** Marca de la app: el logo de Velto sobre su cuadrado negro. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center bg-[linear-gradient(180deg,#2a2a2d,#0c0c0d)] shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.18)] dark:ring-1 dark:ring-white/10',
        className,
      )}
    >
      {/* El tamaño del símbolo es siempre proporcional al cuadrado, como en el logo. */}
      <VeltoMark className="size-[66%]! shrink-0" />
    </span>
  )
}
