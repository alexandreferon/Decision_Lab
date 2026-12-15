import type {
  Calibration,
  Currency,
  Decision,
  HistogramBin,
  MonthlyPoint,
  SensitivityItem,
  SimulationParams,
  SimulationResult,
  Triangular,
} from './types'

export function sampleTriangular({ min, mode, max }: Triangular, u = Math.random()) {
  if (max <= min) return min
  const c = (mode - min) / (max - min)
  return u < c
    ? min + Math.sqrt(u * (max - min) * (mode - min))
    : max - Math.sqrt((1 - u) * (max - min) * (max - mode))
}

function sampleNormal() {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

type Draw = { elasticity: number; uplift: number; costChange: number; growth: number }

function monthProfit(t: number, base: number, draw: Draw, decision: Decision, cal: Calibration) {
  const active = t < decision.durationMonths
  const p = active ? decision.priceChangePct / 100 : 0
  const uplift = active ? draw.uplift / 100 : 0
  const costChange = draw.costChange / 100
  const units = Math.max(0, base * Math.max(0, 1 + draw.elasticity * p) * (1 + uplift))
  const price = cal.avgPrice * (1 + p)
  const unitCost = cal.avgUnitCost * (1 + (active ? costChange : 0))
  const fixed = active ? decision.monthlyFixedCost : 0
  return {
    scenario: units * (price - unitCost) - fixed,
    scenarioRevenue: units * price,
    baseline: base * (cal.avgPrice - cal.avgUnitCost),
    baselineRevenue: base * cal.avgPrice,
  }
}

function deterministicDelta(draw: Draw, decision: Decision, params: SimulationParams, cal: Calibration) {
  let delta = -decision.oneTimeCost
  for (let t = 0; t < params.horizonMonths; t++) {
    const base = cal.avgMonthlyUnits * (1 + draw.growth / 100) ** (t + 1)
    const m = monthProfit(t, base, draw, decision, cal)
    delta += m.scenario - m.baseline
  }
  return delta
}

function quantile(sorted: Float64Array, q: number) {
  if (sorted.length === 0) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

function buildHistogram(sorted: Float64Array, bins = 32): HistogramBin[] {
  const lo = quantile(sorted, 0.005)
  const hi = quantile(sorted, 0.995)
  const width = (hi - lo) / bins || 1
  const result: HistogramBin[] = Array.from({ length: bins }, (_, i) => ({
    start: lo + i * width,
    end: lo + (i + 1) * width,
    count: 0,
  }))
  for (const v of sorted) {
    const idx = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / width)))
    result[idx].count++
  }
  return result
}

export type RunOptions = {
  decision: Decision
  params: SimulationParams
  calibration: Calibration
  confidence: number
  currency: Currency
  onProgress?: (ratio: number) => void
  signal?: AbortSignal
}

export async function runMonteCarlo({
  decision,
  params,
  calibration,
  confidence,
  currency,
  onProgress,
  signal,
}: RunOptions): Promise<SimulationResult> {
  const started = performance.now()
  const N = params.iterations
  const H = params.horizonMonths
  const cv = (calibration.monthlyVolatilityPct / 100) * params.volatilityMultiplier
  const g = calibration.monthlyGrowthPct / 100

  const deltas = new Float64Array(N)
  const monthlyDelta = Array.from({ length: H }, () => new Float64Array(N))
  const monthlyBaselineSum = new Float64Array(H)
  let baselineProfitSum = 0
  let scenarioProfitSum = 0
  let scenarioRevenueSum = 0
  let baselineRevenueSum = 0

  const CHUNK = 2500
  for (let i = 0; i < N; i++) {
    const draw: Draw = {
      elasticity: sampleTriangular(params.elasticity),
      uplift: sampleTriangular(params.demandUpliftPct),
      costChange: sampleTriangular(params.unitCostChangePct),
      growth: calibration.monthlyGrowthPct,
    }
    let delta = -decision.oneTimeCost
    for (let t = 0; t < H; t++) {
      const noise = Math.max(0, 1 + cv * sampleNormal())
      const base = calibration.avgMonthlyUnits * (1 + g) ** (t + 1) * noise
      const m = monthProfit(t, base, draw, decision, calibration)
      const d = m.scenario - m.baseline - (t === 0 ? decision.oneTimeCost : 0)
      delta += m.scenario - m.baseline
      monthlyDelta[t][i] = d
      monthlyBaselineSum[t] += m.baseline
      baselineProfitSum += m.baseline
      scenarioProfitSum += m.scenario
      scenarioRevenueSum += m.scenarioRevenue
      baselineRevenueSum += m.baselineRevenue
    }
    deltas[i] = delta

    if ((i + 1) % CHUNK === 0) {
      if (signal?.aborted) throw new DOMException('Simulation annulée', 'AbortError')
      onProgress?.((i + 1) / N)
      await new Promise((r) => setTimeout(r, 0))
    }
  }
  onProgress?.(1)

  const tail = (1 - confidence / 100) / 2
  const sorted = deltas.slice().sort()
  let sum = 0
  let positive = 0
  for (const v of sorted) {
    sum += v
    if (v > 0) positive++
  }

  const monthly: MonthlyPoint[] = []
  let cumulative = new Float64Array(N)
  for (let t = 0; t < H; t++) {
    const next = new Float64Array(N)
    for (let i = 0; i < N; i++) next[i] = cumulative[i] + monthlyDelta[t][i]
    cumulative = next
    const s = cumulative.slice().sort()
    let ms = 0
    for (const v of s) ms += v
    monthly.push({
      month: t + 1,
      baseline: monthlyBaselineSum[t] / N,
      mean: ms / N,
      low: quantile(s, tail),
      high: quantile(s, 1 - tail),
    })
  }

  const modeDraw: Draw = {
    elasticity: params.elasticity.mode,
    uplift: params.demandUpliftPct.mode,
    costChange: params.unitCostChangePct.mode,
    growth: calibration.monthlyGrowthPct,
  }
  const sensitivityDefs: { label: string; low: Partial<Draw>; high: Partial<Draw> }[] = [
    { label: 'Élasticité-prix', low: { elasticity: params.elasticity.min }, high: { elasticity: params.elasticity.max } },
    { label: 'Hausse de la demande', low: { uplift: params.demandUpliftPct.min }, high: { uplift: params.demandUpliftPct.max } },
    { label: 'Variation du coût unitaire', low: { costChange: params.unitCostChangePct.min }, high: { costChange: params.unitCostChangePct.max } },
    { label: 'Croissance mensuelle', low: { growth: calibration.monthlyGrowthPct - 2 }, high: { growth: calibration.monthlyGrowthPct + 2 } },
  ]
  const sensitivity: SensitivityItem[] = sensitivityDefs
    .map((s) => ({
      label: s.label,
      low: deterministicDelta({ ...modeDraw, ...s.low }, decision, params, calibration),
      high: deterministicDelta({ ...modeDraw, ...s.high }, decision, params, calibration),
    }))
    .sort((a, b) => Math.abs(b.high - b.low) - Math.abs(a.high - a.low))

  return {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()),
    createdAt: new Date().toISOString(),
    durationMs: Math.round(performance.now() - started),
    confidence,
    decision,
    params,
    calibration,
    currency,
    stats: {
      mean: sum / N,
      median: quantile(sorted, 0.5),
      low: quantile(sorted, tail),
      high: quantile(sorted, 1 - tail),
      min: sorted[0],
      max: sorted[N - 1],
      probPositive: (positive / N) * 100,
      baselineProfit: baselineProfitSum / N,
      scenarioProfit: scenarioProfitSum / N - decision.oneTimeCost,
      scenarioRevenue: scenarioRevenueSum / N,
      baselineRevenue: baselineRevenueSum / N,
    },
    histogram: buildHistogram(sorted),
    sensitivity,
    monthly,
  }
}

export function validateParams(params: SimulationParams): string[] {
  const errors: string[] = []
  const tri = (t: Triangular, label: string) => {
    if (![t.min, t.mode, t.max].every(Number.isFinite)) errors.push(`${label} : valeurs numériques requises.`)
    else if (!(t.min <= t.mode && t.mode <= t.max)) errors.push(`${label} : il faut min ≤ probable ≤ max.`)
  }
  tri(params.elasticity, 'Élasticité-prix')
  tri(params.demandUpliftPct, 'Hausse de la demande')
  tri(params.unitCostChangePct, 'Variation du coût unitaire')
  if (params.iterations < 500 || params.iterations > 100000) errors.push('Itérations : entre 500 et 100 000.')
  if (params.horizonMonths < 1 || params.horizonMonths > 36) errors.push('Horizon : entre 1 et 36 mois.')
  return errors
}
