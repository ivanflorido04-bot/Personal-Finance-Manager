import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatPercent } from '@/lib/format'
import { ASSET_COLOR, ASSET_LABEL, type PortfolioSummary } from '@/lib/portfolio'
import { type AssetType } from '@/types/models'

interface AllocationCardProps {
  allocation: PortfolioSummary['allocation']
  focus: AssetType | null
  onFocus: (type: AssetType | null) => void
}

/** Reparto en una barra de colores (como Apple Card) con chips que resaltan un tipo. */
export function AllocationCard({ allocation, focus, onFocus }: AllocationCardProps) {
  const label = allocation
    .map((a) => `${ASSET_LABEL[a.type].many} ${formatPercent(a.share, 1)}`)
    .join(', ')
  return (
    <Card className="p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-headline font-semibold">Reparto</h3>
        {allocation.length > 1 && (
          <span className="hidden text-footnote text-label-3 sm:inline">
            Pulsa un tipo para resaltarlo
          </span>
        )}
      </div>
      <div
        role="img"
        aria-label={label}
        className="mt-4 flex h-4 gap-[3px] overflow-hidden rounded-full"
      >
        {allocation.map((a) => (
          <span
            key={a.type}
            className={cn(
              'h-full transition-opacity duration-300',
              focus && focus !== a.type && 'opacity-30',
            )}
            style={{ width: `${a.share * 100}%`, background: ASSET_COLOR[a.type] }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {allocation.map((a) => (
          <button
            key={a.type}
            type="button"
            aria-pressed={focus === a.type}
            onClick={() => {
              onFocus(focus === a.type ? null : a.type)
            }}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-2 rounded-full px-3 text-[13px] font-medium transition-colors duration-200',
              focus === a.type ? 'bg-fill text-label' : 'bg-fill-2 text-label hover:bg-fill',
            )}
          >
            <span
              aria-hidden
              className="size-2.5 rounded-[3px]"
              style={{ background: ASSET_COLOR[a.type] }}
            />
            {ASSET_LABEL[a.type].many}
            <span className="tabular text-label-2">{formatPercent(a.share, 1)}</span>
          </button>
        ))}
      </div>
    </Card>
  )
}
