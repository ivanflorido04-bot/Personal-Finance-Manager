import { ChevronRight } from 'lucide-react'
import { useMemo } from 'react'

import { Card } from '@/components/ui'
import { formatPercent } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { dividendsByYear } from '@/lib/portfolio'
import { type InvestmentOperation } from '@/types/models'

import { MonthBars } from './MonthBars'

interface DividendsCardProps {
  operations: readonly InvestmentOperation[]
  year: string
  /** Dividendos brutos de los últimos 12 meses entre el valor de las inversiones. */
  yieldOnValue: number | null
  onOpenReport: () => void
}

/** Dividendos a fondo: bruto, retención y neto del año, por mes y años anteriores. */
export function DividendsCard({
  operations,
  year,
  yieldOnValue,
  onOpenReport,
}: DividendsCardProps) {
  const years = useMemo(() => dividendsByYear(operations), [operations])
  const current = years.find((y) => y.year === year)
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
  const values = months.map((m) =>
    operations
      .filter((o) => o.kind === 'dividend' && o.date.startsWith(m))
      .reduce((acc, o) => acc + o.amount - o.fee - o.tax, 0),
  )

  return (
    <Card className="p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-headline font-semibold">Dividendos</h3>
        {yieldOnValue !== null && (
          <span className="text-footnote text-label-2">
            Rentabilidad por dividendo {formatPercent(yieldOnValue, 2)}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[28px] leading-none font-semibold tabular tracking-[-0.03em]">
        {formatMoney(current?.net ?? 0)}
        <span className="text-[14px] font-medium tracking-normal text-label-2">
          {' '}
          netos en {year}
        </span>
      </p>
      <dl className="mt-3 flex gap-6 text-footnote">
        <div>
          <dt className="text-label-2">Bruto</dt>
          <dd className="font-semibold tabular">{formatMoney(current?.gross ?? 0)}</dd>
        </div>
        <div>
          <dt className="text-label-2">Retenido</dt>
          <dd className="font-semibold tabular">{formatMoney(current?.tax ?? 0)}</dd>
        </div>
        <div>
          <dt className="text-label-2">Cobros</dt>
          <dd className="font-semibold tabular">{current?.count ?? 0}</dd>
        </div>
      </dl>
      <div className="mt-4">
        <MonthBars
          months={months}
          values={values}
          label={`Dividendos netos por mes en ${year}`}
          tone="bg-green"
        />
      </div>
      {years.some((y) => y.year !== year) && (
        <ul className="mt-4 space-y-1 border-t border-separator pt-3 text-footnote">
          {years
            .filter((y) => y.year !== year)
            .slice(0, 4)
            .map((y) => (
              <li key={y.year} className="flex justify-between">
                <span className="text-label-2">{y.year}</span>
                <span className="tabular">
                  {formatMoney(y.net)} netos · {formatMoney(y.gross)} brutos
                </span>
              </li>
            ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onOpenReport}
        className="group mt-4 flex w-full cursor-pointer items-center justify-between rounded-[14px] bg-fill-2 px-4 py-3 text-left text-[14px] font-medium transition-colors hover:bg-fill"
      >
        Informe para la renta
        <ChevronRight
          className="size-4 text-label-3 transition-transform duration-200 group-hover:translate-x-0.5"
          strokeWidth={2.5}
        />
      </button>
    </Card>
  )
}
