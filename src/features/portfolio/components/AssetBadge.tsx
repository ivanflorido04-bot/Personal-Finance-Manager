import { ASSET_COLOR } from '@/lib/portfolio'
import { type Investment } from '@/types/models'

/** Cuadrado con las letras del ticker, teñido con el color de su tipo. */
export function AssetBadge({ investment }: { investment: Investment }) {
  const text = (investment.symbol || investment.name).slice(0, 4).toUpperCase()
  const color = ASSET_COLOR[investment.type]
  return (
    <span
      aria-hidden
      className="flex size-10 shrink-0 items-center justify-center rounded-[12px] text-[11px] font-bold tracking-[-0.01em] text-label"
      style={{ background: `color-mix(in oklab, ${color} 20%, transparent)` }}
    >
      {text}
    </span>
  )
}
