'use client'

import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCurrency, formatNumber, formatSignedCurrency } from '@/lib/format'
import type { Currency, HistogramBin, MonthlyPoint, SensitivityItem } from '@/lib/types'

const axis = { fontSize: 12, fill: 'var(--muted-foreground)' }
const tooltipStyle = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  fontSize: 13,
}

export function DistributionChart({
  bins,
  currency,
  low,
  high,
  mean,
}: {
  bins: HistogramBin[]
  currency: Currency
  low: number
  high: number
  mean: number
}) {
  const data = bins.map((b) => ({ ...b, mid: (b.start + b.end) / 2 }))
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 12, left: 0, bottom: 0 }} barCategoryGap={1}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="mid"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={axis}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatCurrency(v, currency, true)}
          />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => formatNumber(v)} />
          <Tooltip
            cursor={{ fill: 'var(--muted)' }}
            contentStyle={tooltipStyle}
            labelFormatter={(_, p) => {
              const b = p?.[0]?.payload as HistogramBin | undefined
              return b ? `${formatCurrency(b.start, currency)} à ${formatCurrency(b.end, currency)}` : ''
            }}
            formatter={(v) => [formatNumber(Number(v)), 'Scénarios']}
          />
          <ReferenceLine x={0} stroke="var(--foreground)" strokeWidth={1.5} />
          <ReferenceLine x={low} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
          <ReferenceLine x={high} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
          <ReferenceLine x={mean} stroke="var(--chart-2)" strokeWidth={2} />
          <Bar dataKey="count" isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.start} fill={d.mid >= 0 ? 'var(--chart-1)' : 'var(--destructive)'} fillOpacity={0.85} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function CumulativeChart({ data, currency }: { data: MonthlyPoint[]; currency: Currency }) {
  const chart = data.map((d) => ({ month: `M${d.month}`, band: [d.low, d.high], mean: d.mean }))
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chart} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={64} tickFormatter={(v) => formatCurrency(v, currency, true)} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v, name) => {
              if (Array.isArray(v)) return [`${formatSignedCurrency(Number(v[0]), currency)} à ${formatSignedCurrency(Number(v[1]), currency)}`, 'Intervalle']
              return [formatSignedCurrency(Number(v), currency), name === 'mean' ? 'Moyenne' : String(name)]
            }}
          />
          <ReferenceLine y={0} stroke="var(--foreground)" strokeWidth={1} />
          <Area type="monotone" dataKey="band" stroke="none" fill="var(--chart-1)" fillOpacity={0.18} isAnimationActive={false} />
          <Line type="monotone" dataKey="mean" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function SensitivityChart({ items, currency }: { items: SensitivityItem[]; currency: Currency }) {
  const max = Math.max(1, ...items.flatMap((i) => [Math.abs(i.low), Math.abs(i.high)]))
  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => {
        const a = Math.min(item.low, item.high)
        const b = Math.max(item.low, item.high)
        const left = 50 + (a / max) * 50
        const width = ((b - a) / max) * 50
        return (
          <li key={item.label} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{item.label}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {formatSignedCurrency(a, currency, true)} → {formatSignedCurrency(b, currency, true)}
              </span>
            </div>
            <div className="relative h-3 rounded-full bg-muted" aria-hidden>
              <span className="absolute inset-y-0 left-1/2 w-px bg-foreground/40" />
              <span
                className="absolute inset-y-0 rounded-full bg-chart-1"
                style={{ left: `${left}%`, width: `${Math.max(width, 0.8)}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
