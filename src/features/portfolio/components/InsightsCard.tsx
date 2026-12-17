import { ChartPie, Scale, Sigma, TrendingDown, TrendingUp } from 'lucide-react'

import { IconTile, ListGroup, ListRow, SectionHeader } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatPercent } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { ALLOCATION_LABEL, formatReturn, type PortfolioSummary } from '@/lib/portfolio'

const nameOf = (p: PortfolioSummary['positions'][number]) =>
  p.investment.symbol || p.investment.name

function concentrationLabel(share: number) {
  if (share >= 0.5) return 'Alta'
  if (share >= 0.3) return 'Moderada'
  return 'Repartida'
}

/** Datos destacados de la cartera, todos calculados con tus operaciones. */
export function InsightsCard({ portfolio }: { portfolio: PortfolioSummary }) {
  const ranked = portfolio.held
    .filter((p) => p.returnRatio !== null)
    .sort((a, b) => (b.returnRatio ?? 0) - (a.returnRatio ?? 0))
  const best = ranked[0]
  const worst = ranked.length > 1 ? ranked.at(-1) : undefined
  const biggest = [...portfolio.held].sort((a, b) => b.value - a.value)[0]
  const biggestShare =
    biggest && portfolio.holdingsValue > 0 ? biggest.value / portfolio.holdingsValue : null
  const topCategory = portfolio.allocation[0]
  const resultUp = portfolio.totalResult >= 0
  const bestRatio = best?.returnRatio ?? null
  const worstRatio = worst?.returnRatio ?? null

  return (
    <section>
      <SectionHeader title="Destacado" />
      <ListGroup>
        <ListRow
          leading={<IconTile icon={Sigma} color="accent" size="sm" />}
          title="Resultado total"
          subtitle="Sin vender, ventas y dividendos"
          trailing={
            <span
              className={cn('font-semibold tabular', resultUp ? 'text-income' : 'text-expense')}
            >
              {formatMoney(portfolio.totalResult, { sign: true })}
            </span>
          }
        />
        {best && bestRatio !== null && (
          <ListRow
            leading={<IconTile icon={TrendingUp} color="green" size="sm" />}
            title="Mejor inversión"
            subtitle={best.investment.name}
            trailing={
              <span
                className={cn(
                  'font-semibold tabular',
                  bestRatio >= 0 ? 'text-income' : 'text-expense',
                )}
              >
                {nameOf(best)} {formatReturn(bestRatio)}
              </span>
            }
          />
        )}
        {worst && worstRatio !== null && (
          <ListRow
            leading={<IconTile icon={TrendingDown} color="red" size="sm" />}
            title="Peor inversión"
            subtitle={worst.investment.name}
            trailing={
              <span
                className={cn(
                  'font-semibold tabular',
                  worstRatio >= 0 ? 'text-income' : 'text-expense',
                )}
              >
                {nameOf(worst)} {formatReturn(worstRatio)}
              </span>
            }
          />
        )}
        {biggest && biggestShare !== null && (
          <ListRow
            leading={<IconTile icon={Scale} color="orange" size="sm" />}
            title="Concentración"
            subtitle={`${nameOf(biggest)} es el ${formatPercent(biggestShare, 1)} de tus inversiones`}
            trailing={
              <span className="font-semibold text-label-2">{concentrationLabel(biggestShare)}</span>
            }
          />
        )}
        {topCategory && (
          <ListRow
            leading={<IconTile icon={ChartPie} color="indigo" size="sm" />}
            title="Mayor peso"
            subtitle={`${String(portfolio.allocation.length)} ${portfolio.allocation.length === 1 ? 'categoría' : 'categorías'} en tu cartera`}
            trailing={
              <span className="font-semibold tabular">
                {ALLOCATION_LABEL[topCategory.key]} {formatPercent(topCategory.share, 1)}
              </span>
            }
          />
        )}
      </ListGroup>
    </section>
  )
}
