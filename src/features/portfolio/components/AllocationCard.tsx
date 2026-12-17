import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatPercent } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import {
  ALLOCATION_LABEL,
  ASSET_COLOR,
  type AllocationKey,
  type PortfolioSummary,
} from '@/lib/portfolio'

interface AllocationCardProps {
  allocation: PortfolioSummary['allocation']
  total: number
  focus: AllocationKey | null
  onFocus: (key: AllocationKey | null) => void
}

const R = 42
const C = 2 * Math.PI * R
/** Hueco entre segmentos, en la misma unidad que la circunferencia. */
const GAP = 1.6

/** Reparto en un donut limpio, con el total en el centro y la leyenda con % y €. */
export function AllocationCard({ allocation, total, focus, onFocus }: AllocationCardProps) {
  const label = allocation
    .map((a) => `${ALLOCATION_LABEL[a.key]} ${formatPercent(a.share, 1)}`)
    .join(', ')
  const gap = allocation.length > 1 ? GAP : 0
  // Dónde empieza cada segmento: la suma de los anteriores.
  const starts = allocation.map((_, i) =>
    allocation.slice(0, i).reduce((acc, a) => acc + a.share * C, 0),
  )
  const focused = allocation.find((a) => a.key === focus)

  return (
    <Card className="p-5 md:p-6">
      <h3 className="text-headline font-semibold">Reparto</h3>
      <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-center lg:flex-col">
        <div role="img" aria-label={label} className="relative size-[168px] shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--fill-2)" strokeWidth="11" />
            {allocation.map((a, i) => {
              const len = Math.max(0, a.share * C - gap)
              return (
                <circle
                  key={a.key}
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke={ASSET_COLOR[a.key]}
                  strokeWidth="11"
                  strokeDasharray={`${String(len)} ${String(C - len)}`}
                  strokeDashoffset={-(starts[i] ?? 0)}
                  className={cn(
                    'transition-opacity duration-300',
                    focus && focus !== a.key && 'opacity-25',
                  )}
                />
              )
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[12px] font-medium text-label-2">
              {focused ? ALLOCATION_LABEL[focused.key] : 'Total'}
            </span>
            <span className="mt-0.5 text-[17px] font-semibold tabular tracking-[-0.02em]">
              {formatMoney(focused ? focused.value : total)}
            </span>
            {focused && (
              <span className="text-[12px] tabular text-label-2">
                {formatPercent(focused.share, 1)}
              </span>
            )}
          </div>
        </div>

        <ul className="w-full min-w-0 flex-1 space-y-0.5">
          {allocation.map((a) => (
            <li key={a.key}>
              <button
                type="button"
                aria-pressed={focus === a.key}
                onClick={() => {
                  onFocus(focus === a.key ? null : a.key)
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-2.5 py-2 text-left text-[14px] transition-[background-color,opacity] duration-200 hover:bg-fill-2',
                  focus === a.key && 'bg-fill-2',
                  focus && focus !== a.key && 'opacity-50',
                )}
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ background: ASSET_COLOR[a.key] }}
                />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {ALLOCATION_LABEL[a.key]}
                </span>
                <span className="w-14 text-right tabular text-label-2">
                  {formatPercent(a.share, 1)}
                </span>
                <span className="w-[92px] text-right font-semibold tabular">
                  {formatMoney(a.value)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
