import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { formatMonth } from '@/lib/dates'
import { type MonthPoint } from '@/lib/finance'
import { formatMoneyCompact } from '@/lib/money'

import { ChartTooltip } from './ChartTooltip'

const axis = { fontSize: 11, fill: 'var(--label-3)', fontWeight: 500 }

export function BalanceChart({ data }: { data: MonthPoint[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Evolución de tu dinero total por meses">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="balance-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-line)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--chart-line)" stopOpacity={0} />
            </linearGradient>
          </defs>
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
            content={<ChartTooltip labels={{ total: 'Tu dinero' }} />}
            cursor={{ stroke: 'var(--label-3)', strokeWidth: 1, strokeDasharray: '3 3' }}
          />
          <Area
            type="monotone"
            dataKey="total"
            stroke="var(--chart-line)"
            strokeWidth={2.25}
            fill="url(#balance-fill)"
            dot={{ r: 0 }}
            activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--surface)' }}
            animationDuration={1100}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
