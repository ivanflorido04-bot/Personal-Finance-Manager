import { Sparkline } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { ASSET_LABEL, formatQuantity, type Position } from '@/lib/portfolio'

import { AssetBadge } from './AssetBadge'
import { ChangePill } from './ChangePill'

interface InvestmentRowProps {
  position: Position
  /** Valores para la mini gráfica. */
  trend: readonly number[]
  onSelect: () => void
  dimmed?: boolean
}

export function InvestmentRow({ position, trend, onSelect, dimmed = false }: InvestmentRowProps) {
  const { investment, quantity } = position
  const unit = investment.type === 'stock' ? (quantity === 1 ? 'acción' : 'acciones') : 'part.'
  const up = (position.returnRatio ?? 0) >= 0
  return (
    <li className={cn('transition-opacity duration-300', dimmed && 'opacity-35')}>
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors duration-200 hover:bg-fill-2 active:bg-fill"
      >
        <AssetBadge investment={investment} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold tracking-[-0.012em]">
            {investment.symbol || investment.name}
          </p>
          <p className="mt-0.5 truncate text-footnote text-label-2">
            {investment.symbol ? `${investment.name} · ` : ''}
            {quantity > 0
              ? `${formatQuantity(quantity)} ${unit}`
              : ASSET_LABEL[investment.type].one}
          </p>
        </div>
        <Sparkline
          values={trend}
          color={up ? 'var(--green)' : 'var(--red)'}
          label={`Evolución de ${investment.name}`}
          className="hidden h-7 w-[72px] shrink-0 sm:block"
        />
        <div className="shrink-0 text-right">
          <p className="text-[15px] font-semibold tabular">{formatMoney(position.value)}</p>
          <ChangePill ratio={position.returnRatio} className="mt-1" />
        </div>
      </button>
    </li>
  )
}
