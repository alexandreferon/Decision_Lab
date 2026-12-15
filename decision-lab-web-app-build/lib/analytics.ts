import type { Calibration, SaleRow } from './types'

export type MonthlyAggregate = {
  key: string
  units: number
  revenue: number
  cost: number
  profit: number
}

export function aggregateByMonth(rows: SaleRow[]): MonthlyAggregate[] {
  const map = new Map<string, MonthlyAggregate>()
  for (const r of rows) {
    const key = r.date.slice(0, 7)
    const m = map.get(key) ?? { key, units: 0, revenue: 0, cost: 0, profit: 0 }
    m.units += r.quantite
    m.revenue += r.quantite * r.prixUnitaire
    m.cost += r.quantite * r.coutUnitaire
    m.profit = m.revenue - m.cost
    map.set(key, m)
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key))
}

export function aggregateByCategory(rows: SaleRow[]) {
  const map = new Map<string, { categorie: string; revenue: number; units: number }>()
  for (const r of rows) {
    const c = map.get(r.categorie) ?? { categorie: r.categorie, revenue: 0, units: 0 }
    c.revenue += r.quantite * r.prixUnitaire
    c.units += r.quantite
    map.set(r.categorie, c)
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue)
}

export function summarize(rows: SaleRow[]) {
  let units = 0
  let revenue = 0
  let cost = 0
  const products = new Set<string>()
  for (const r of rows) {
    units += r.quantite
    revenue += r.quantite * r.prixUnitaire
    cost += r.quantite * r.coutUnitaire
    products.add(r.produit)
  }
  return {
    units,
    revenue,
    profit: revenue - cost,
    marginPct: revenue > 0 ? ((revenue - cost) / revenue) * 100 : 0,
    avgPrice: units > 0 ? revenue / units : 0,
    products: products.size,
  }
}

export function computeCalibration(rows: SaleRow[]): Calibration {
  const months = aggregateByMonth(rows)
  const totals = summarize(rows)
  const unitsSeries = months.map((m) => m.units)
  const n = unitsSeries.length
  const mean = n > 0 ? unitsSeries.reduce((a, b) => a + b, 0) / n : 0
  const variance = n > 1 ? unitsSeries.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) : 0
  const cv = mean > 0 ? (Math.sqrt(variance) / mean) * 100 : 0

  let growth = 0
  if (n >= 3) {
    const xs = unitsSeries.map((_, i) => i)
    const ys = unitsSeries.map((u) => Math.log(Math.max(u, 1)))
    const xm = xs.reduce((a, b) => a + b, 0) / n
    const ym = ys.reduce((a, b) => a + b, 0) / n
    const num = xs.reduce((acc, x, i) => acc + (x - xm) * (ys[i] - ym), 0)
    const den = xs.reduce((acc, x) => acc + (x - xm) ** 2, 0)
    growth = den > 0 ? (Math.exp(num / den) - 1) * 100 : 0
  }

  return {
    avgMonthlyUnits: Math.round(mean),
    avgPrice: Math.round(totals.avgPrice * 100) / 100,
    avgUnitCost: totals.units > 0 ? Math.round(((totals.revenue - totals.profit) / totals.units) * 100) / 100 : 0,
    monthlyVolatilityPct: Math.round(Math.min(cv, 80) * 10) / 10,
    monthlyGrowthPct: Math.round(Math.max(-10, Math.min(10, growth)) * 100) / 100,
    monthsObserved: n,
    validatedAt: null,
  }
}
