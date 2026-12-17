import { Target } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Card, DecimalInput } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatPercent } from '@/lib/format'
import { formatMoney, parseMoney } from '@/lib/money'
import { getRebalance, type Position } from '@/lib/portfolio'

import { AssetBadge } from './AssetBadge'

interface RebalanceCardProps {
  positions: readonly Position[]
  onSetTargets: () => void
}

/** Objetivo de reparto y cuánto comprar de cada inversión con tu próxima aportación. */
export function RebalanceCard({ positions, onSetTargets }: RebalanceCardProps) {
  const [input, setInput] = useState('')
  const amount = parseMoney(input) ?? 0
  const rows = useMemo(() => getRebalance(positions, amount), [positions, amount])
  const sumTargets = positions.reduce((acc, p) => acc + (p.investment.targetShare ?? 0), 0)

  if (rows.length === 0) {
    return (
      <Card className="p-5 md:p-6">
        <h3 className="text-headline font-semibold">Objetivo</h3>
        <p className="mt-2 text-footnote text-pretty text-label-2">
          Define qué peso quieres que tenga cada inversión (por ejemplo, 80 % en un ETF global y 20
          % en acciones). Velto te dirá cuánto comprar de cada una para mantener ese reparto.
        </p>
        <button
          type="button"
          onClick={onSetTargets}
          className="mt-4 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent/11 px-3.5 text-[13px] font-medium text-accent transition-colors hover:bg-accent/16"
        >
          <Target className="size-4" /> Definir objetivos
        </button>
      </Card>
    )
  }

  return (
    <Card className="p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-headline font-semibold">Objetivo</h3>
        {Math.round(sumTargets) !== 100 && (
          <span className="text-footnote text-orange">
            Tus objetivos suman {Math.round(sumTargets)} %
          </span>
        )}
      </div>
      <div className="mt-4">
        <label
          htmlFor="rebalance-amount"
          className="mb-1.5 block px-1 text-footnote font-medium text-label-2"
        >
          ¿Cuánto vas a invertir?
        </label>
        <DecimalInput
          id="rebalance-amount"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
          }}
          placeholder="0,00 €"
        />
      </div>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => {
          const off = r.current - r.target
          return (
            <li key={r.position.investment.id} className="flex items-center gap-3">
              <AssetBadge investment={r.position.investment} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold">
                  {r.position.investment.symbol || r.position.investment.name}
                </p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-fill">
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${Math.min(100, r.current * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-[12px] tabular text-label-2">
                  {formatPercent(r.current, 1)} de {formatPercent(r.target, 1)}
                  {Math.abs(off) >= 0.02 && (
                    <span className={off > 0 ? 'text-orange' : 'text-label-3'}>
                      {' '}
                      · {off > 0 ? 'te pasas' : 'te falta'}
                    </span>
                  )}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p
                  className={cn(
                    'text-[15px] font-semibold tabular',
                    r.buy > 0 ? 'text-accent' : 'text-label-3',
                  )}
                >
                  {amount > 0 ? (r.buy > 0 ? `+${formatMoney(r.buy)}` : '—') : ''}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 text-footnote text-pretty text-label-3">
        Reparte la aportación entre lo que está por debajo de su objetivo, sin vender nada. Cambia
        los objetivos en la ficha de cada inversión.
      </p>
    </Card>
  )
}
