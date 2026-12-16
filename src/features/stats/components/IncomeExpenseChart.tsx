import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { formatMonth } from '@/lib/dates'
import { type MonthPoint } from '@/lib/finance'
import { formatMoneyCompact } from '@/lib/money'

import { ChartTooltip } from './ChartTooltip'

const axis = { fontSize: 11, fill: 'var(--label-3)', fontWeight: 500 }

export function IncomeExpenseLegend() {
  return (
    <div className="flex items-center gap-4 text-footnote font-medium text-label-2">
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-(--chart-income)" aria-hidden /> Ingresos
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-(--chart-expense)" aria-hidden /> Gastos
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
          <CartesianGrid vertical={false} stroke="var(--separator)" strokeDasharray="2 4" />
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
            width={56}
          />
          <Tooltip
            content={<ChartTooltip labels={{ income: 'Ingresos', expense: 'Gastos' }} />}
            cursor={{ fill: 'var(--fill-2)', radius: 8 }}
          />
          <Bar
            dataKey="income"
            fill="var(--chart-income)"
            radius={[6, 6, 2, 2]}
            maxBarSize={22}
            animationDuration={900}
            animationEasing="ease-out"
          />
          <Bar
            dataKey="expense"
            fill="var(--chart-expense)"
            radius={[6, 6, 2, 2]}
            maxBarSize={22}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
