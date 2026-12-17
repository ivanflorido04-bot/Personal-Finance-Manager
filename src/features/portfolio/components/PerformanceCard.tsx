import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'
import { lastMonthKeys } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { formatReturn } from '@/lib/portfolio'

import { MonthBars } from './MonthBars'

interface PerformanceCardProps {
  /** Rentabilidad anual equivalente (TIR) o null si aún no se puede calcular. */
  annual: number | null
  /** Lo aportado (positivo) o retirado cada mes. */
  byMonth: Map<string, number>
  fees: number
}

/** Rentabilidad real: anual (como la TAE), lo aportado y lo pagado en comisiones. */
export function PerformanceCard({ annual, byMonth, fees }: PerformanceCardProps) {
  const months = lastMonthKeys(12)
  const values = months.map((m) => byMonth.get(m) ?? 0)
  const total = [...byMonth.values()].reduce((a, b) => a + b, 0)
  const last12 = values.reduce((a, b) => a + b, 0)
  return (
    <Card className="p-5 md:p-6">
      <h3 className="text-headline font-semibold">Rentabilidad</h3>
      <dl className="mt-4 grid grid-cols-3 gap-4">
        <div>
          <dt className="text-footnote text-label-2">Anual (TIR)</dt>
          <dd
            className={cn(
              'mt-0.5 text-[16px] font-semibold tabular tracking-[-0.02em] sm:text-[20px]',
              annual === null ? 'text-label-3' : annual >= 0 ? 'text-income' : 'text-expense',
            )}
          >
            {annual === null ? '—' : formatReturn(annual)}
          </dd>
        </div>
        <div>
          <dt className="text-footnote text-label-2">Aportado</dt>
          <dd className="mt-0.5 text-[16px] font-semibold tabular tracking-[-0.02em] sm:text-[20px]">
            {formatMoney(total)}
          </dd>
        </div>
        <div>
          <dt className="text-footnote text-label-2">Comisiones</dt>
          <dd className="mt-0.5 text-[16px] font-semibold tabular tracking-[-0.02em] sm:text-[20px]">
            {formatMoney(fees)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-footnote text-pretty text-label-3">
        {annual === null
          ? 'La rentabilidad anual aparece cuando la cartera tiene al menos un mes.'
          : 'Tiene en cuenta cuándo metiste y sacaste cada euro, como la TAE de un depósito.'}
      </p>
      <div className="mt-5">
        <div className="mb-2 flex items-baseline justify-between text-footnote">
          <span className="font-medium text-label-2">Aportado cada mes</span>
          <span className="tabular text-label-2">Últimos 12 meses: {formatMoney(last12)}</span>
        </div>
        <MonthBars months={months} values={values} label="Dinero aportado cada mes" />
      </div>
    </Card>
  )
}
