import { formatMonth } from '@/lib/dates'
import { formatMoney } from '@/lib/money'

interface Entry {
  name?: string | number
  value?: number | string | readonly (number | string)[]
  color?: string
  dataKey?: string | number | ((obj: unknown) => unknown)
}

interface ChartTooltipProps {
  active?: boolean
  payload?: readonly Entry[]
  label?: string | number
  labels: Record<string, string>
}

/** Tooltip con el estilo de la app, en vez del de Recharts. */
export function ChartTooltip({ active, payload, label, labels }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-40 rounded-xl bg-elevated px-3.5 py-2.5 text-[13px] shadow-[0_8px_30px_rgb(0_0_0/0.16)] ring-1 ring-separator">
      <p className="mb-1.5 font-semibold">{formatMonth(String(label))}</p>
      <ul className="space-y-1">
        {payload.map((entry) => {
          const key = String(entry.dataKey)
          return (
            <li key={key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-label-2">
                <span
                  className="size-2 rounded-full"
                  style={{ background: entry.color }}
                  aria-hidden
                />
                {labels[key] ?? key}
              </span>
              <span className="font-semibold tabular">{formatMoney(Number(entry.value))}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
