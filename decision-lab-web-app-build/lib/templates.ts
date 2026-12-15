import type { Decision, DecisionType, Settings, SimulationParams } from './types'

export type DecisionTemplate = {
  type: DecisionType
  label: string
  summary: string
  decision: Omit<Decision, 'type'>
  params: Omit<SimulationParams, 'iterations' | 'horizonMonths'>
}

export const DECISION_TEMPLATES: DecisionTemplate[] = [
  {
    type: 'prix',
    label: 'Changer les prix',
    summary: 'Augmenter ou baisser le prix moyen de la boutique.',
    decision: {
      title: 'Hausse de prix de 8 % sur toute la collection',
      description: 'Augmenter les prix pour compenser la hausse des coûts fournisseurs, sans changer l’offre.',
      priceChangePct: 8,
      durationMonths: 12,
      monthlyFixedCost: 0,
      oneTimeCost: 0,
    },
    params: {
      elasticity: { min: -2, mode: -1.2, max: -0.5 },
      demandUpliftPct: { min: 0, mode: 0, max: 0 },
      unitCostChangePct: { min: 0, mode: 0, max: 0 },
      volatilityMultiplier: 1,
    },
  },
  {
    type: 'promotion',
    label: 'Lancer une promotion',
    summary: 'Remise temporaire pour stimuler les ventes.',
    decision: {
      title: 'Soldes de mi-saison −20 % pendant 1 mois',
      description: 'Remise de 20 % sur l’ensemble du catalogue pendant un mois pour écouler le stock.',
      priceChangePct: -20,
      durationMonths: 1,
      monthlyFixedCost: 300,
      oneTimeCost: 0,
    },
    params: {
      elasticity: { min: -2.5, mode: -1.6, max: -0.8 },
      demandUpliftPct: { min: 0, mode: 5, max: 15 },
      unitCostChangePct: { min: 0, mode: 0, max: 0 },
      volatilityMultiplier: 1,
    },
  },
  {
    type: 'marketing',
    label: 'Campagne marketing',
    summary: 'Investir en publicité ou influence pour attirer du trafic.',
    decision: {
      title: 'Campagne Instagram + influenceuses, 3 mois',
      description: 'Budget mensuel de publicité sur Instagram et collaborations avec 3 micro-influenceuses.',
      priceChangePct: 0,
      durationMonths: 3,
      monthlyFixedCost: 1500,
      oneTimeCost: 800,
    },
    params: {
      elasticity: { min: -1.5, mode: -1, max: -0.5 },
      demandUpliftPct: { min: 2, mode: 12, max: 25 },
      unitCostChangePct: { min: 0, mode: 0, max: 0 },
      volatilityMultiplier: 1.1,
    },
  },
  {
    type: 'collection',
    label: 'Nouvelle collection',
    summary: 'Lancer une capsule ou une nouvelle gamme de produits.',
    decision: {
      title: 'Capsule « Lin d’été » de 6 pièces',
      description: 'Lancement d’une capsule premium en lin, prix moyen plus élevé et coûts de production supérieurs.',
      priceChangePct: 5,
      durationMonths: 6,
      monthlyFixedCost: 400,
      oneTimeCost: 4500,
    },
    params: {
      elasticity: { min: -1.4, mode: -0.9, max: -0.4 },
      demandUpliftPct: { min: -2, mode: 10, max: 22 },
      unitCostChangePct: { min: 3, mode: 6, max: 12 },
      volatilityMultiplier: 1.25,
    },
  },
  {
    type: 'personnalise',
    label: 'Décision personnalisée',
    summary: 'Définissez librement chaque hypothèse.',
    decision: {
      title: 'Ma décision',
      description: '',
      priceChangePct: 0,
      durationMonths: 6,
      monthlyFixedCost: 0,
      oneTimeCost: 0,
    },
    params: {
      elasticity: { min: -1.5, mode: -1, max: -0.5 },
      demandUpliftPct: { min: -5, mode: 0, max: 5 },
      unitCostChangePct: { min: -2, mode: 0, max: 2 },
      volatilityMultiplier: 1,
    },
  },
]

export const DECISION_TYPE_LABELS: Record<DecisionType, string> = Object.fromEntries(
  DECISION_TEMPLATES.map((t) => [t.type, t.label]),
) as Record<DecisionType, string>

export function getTemplate(type: DecisionType) {
  return DECISION_TEMPLATES.find((t) => t.type === type) ?? DECISION_TEMPLATES[0]
}

export const DEFAULT_SETTINGS: Settings = {
  storeName: 'Atelier Lin & Coton',
  currency: 'EUR',
  defaultIterations: 10000,
  confidence: 90,
  autoSave: true,
}

export function defaultDecision(): Decision {
  const t = DECISION_TEMPLATES[0]
  return { type: t.type, ...t.decision }
}

export function defaultParams(iterations = DEFAULT_SETTINGS.defaultIterations): SimulationParams {
  const t = DECISION_TEMPLATES[0]
  return { iterations, horizonMonths: 12, ...structuredClone(t.params) }
}
