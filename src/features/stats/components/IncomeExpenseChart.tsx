import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { formatMonth } from '@/lib/dates'
import { type MonthPoint } from '@/lib/finance'
import { formatMoneyCompact } from '@/lib/money'

import { ChartTooltip } from './ChartTooltip'

const axis = { fontSize: 12, fill: 'var(--label-2)' }

export function IncomeExpenseLegend() {
  return (
    <div className="flex items-center gap-4 text-[13px] text-label-2">
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[3px] bg-(--chart-income)" aria-hidden /> Ingresos
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[3px] bg-(--chart-expense)" aria-hidden /> Gastos
      </span>
    </div>
  )
}

export function IncomeExpenseChart({ data }: { data: MonthPoint[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Ingresos y gastos por mes">
      <ResponsiveContainer>
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          barGap={2}
          barCategoryGap="28%"
        >
          <CartesianGrid vertical={false} stroke="var(--separator)" />
          <XAxis
            dataKey="key"
            tickFormatter={(k: string) => formatMonth(k, 'short')}
            tick={axis}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />
          <YAxis
            tickFormatter={(v: number) => formatMoneyCompact(v)}
            tick={axis}
            tickLine={false}
            axisLine={false}
            width={64}
          />
          <Tooltip
            content={<ChartTooltip labels={{ income: 'Ingresos', expense: 'Gastos' }} />}
            cursor={{ fill: 'var(--fill-2)' }}
          />
          <Bar
            dataKey="income"
            fill="var(--chart-income)"
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
            animationDuration={600}
          />
          <Bar
            dataKey="expense"
            fill="var(--chart-expense)"
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
            animationDuration={600}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
