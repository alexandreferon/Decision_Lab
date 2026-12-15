'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCurrency, formatMonthKey, formatNumber } from '@/lib/format'
import type { MonthlyAggregate } from '@/lib/analytics'
import type { Currency } from '@/lib/types'

const axis = { fontSize: 12, fill: 'var(--muted-foreground)' }
const tooltipStyle = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  fontSize: 13,
}

export function MonthlySalesChart({ data, currency }: { data: MonthlyAggregate[]; currency: Currency }) {
  const chart = data.map((d) => ({ ...d, label: formatMonthKey(d.key) }))
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
          <YAxis
            tick={axis}
            tickLine={false}
            axisLine={false}
            width={64}
            tickFormatter={(v) => formatCurrency(v, currency, true)}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v, name) => [formatCurrency(Number(v), currency), name === 'revenue' ? 'Chiffre d’affaires' : 'Marge brute']}
          />
          <Area type="monotone" dataKey="revenue" stroke="var(--chart-1)" strokeWidth={2} fill="url(#rev)" />
          <Area type="monotone" dataKey="profit" stroke="var(--chart-2)" strokeWidth={2} fill="transparent" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function CategoryChart({
  data,
  currency,
}: {
  data: { categorie: string; revenue: number }[]
  currency: Currency
}) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="categorie" tick={axis} tickLine={false} axisLine={false} width={92} />
          <Tooltip
            cursor={{ fill: 'var(--muted)' }}
            contentStyle={tooltipStyle}
            formatter={(v) => [formatCurrency(Number(v), currency), 'Chiffre d’affaires']}
          />
          <Bar dataKey="revenue" radius={[0, 4, 4, 0]}>
            {data.map((d, i) => (
              <Cell key={d.categorie} fill={i === 0 ? 'var(--chart-1)' : 'var(--chart-3)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function MonthlyUnitsChart({ data }: { data: MonthlyAggregate[] }) {
  const chart = data.map((d) => ({ ...d, label: formatMonthKey(d.key) }))
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={48} tickFormatter={(v) => formatNumber(v)} />
          <Tooltip
            cursor={{ fill: 'var(--muted)' }}
            contentStyle={tooltipStyle}
            formatter={(v) => [formatNumber(Number(v)), 'Unités vendues']}
          />
          <Bar dataKey="units" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
