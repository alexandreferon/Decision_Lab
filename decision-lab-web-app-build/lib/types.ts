export type SaleRow = {
  date: string
  produit: string
  categorie: string
  quantite: number
  prixUnitaire: number
  coutUnitaire: number
  canal: string
}

export type Dataset = {
  name: string
  source: 'exemple' | 'import'
  rows: SaleRow[]
  importedAt: string
}

export type Calibration = {
  avgMonthlyUnits: number
  avgPrice: number
  avgUnitCost: number
  monthlyVolatilityPct: number
  monthlyGrowthPct: number
  monthsObserved: number
  validatedAt: string | null
}

export type DecisionType = 'prix' | 'promotion' | 'marketing' | 'collection' | 'personnalise'

export type Decision = {
  type: DecisionType
  title: string
  description: string
  priceChangePct: number
  durationMonths: number
  monthlyFixedCost: number
  oneTimeCost: number
}

export type Triangular = { min: number; mode: number; max: number }

export type SimulationParams = {
  iterations: number
  horizonMonths: number
  elasticity: Triangular
  demandUpliftPct: Triangular
  unitCostChangePct: Triangular
  volatilityMultiplier: number
}

export type HistogramBin = { start: number; end: number; count: number }

export type SensitivityItem = { label: string; low: number; high: number }

export type MonthlyPoint = {
  month: number
  baseline: number
  mean: number
  low: number
  high: number
}

export type SimulationStats = {
  mean: number
  median: number
  low: number
  high: number
  min: number
  max: number
  probPositive: number
  baselineProfit: number
  scenarioProfit: number
  scenarioRevenue: number
  baselineRevenue: number
}

export type SimulationResult = {
  id: string
  createdAt: string
  durationMs: number
  confidence: number
  decision: Decision
  params: SimulationParams
  calibration: Calibration
  currency: Currency
  stats: SimulationStats
  histogram: HistogramBin[]
  sensitivity: SensitivityItem[]
  monthly: MonthlyPoint[]
}

export type Currency = 'EUR' | 'USD' | 'GBP' | 'CHF' | 'CAD' | 'MAD'

export type Settings = {
  storeName: string
  currency: Currency
  defaultIterations: number
  confidence: 80 | 90 | 95
  autoSave: boolean
}
