'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { BarChart3, Download, RefreshCw, Save, SlidersHorizontal } from 'lucide-react'
import { CumulativeChart, DistributionChart, SensitivityChart } from '@/components/charts/result-charts'
import { Card, CardHeader, Disclaimer, EmptyState, PageHeader, PageLoading, Stat } from '@/components/shared/primitives'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatCurrency, formatDateTime, formatNumber, formatPct, formatSignedCurrency } from '@/lib/format'
import { useDecisionLab } from '@/lib/store'
import { DECISION_TYPE_LABELS } from '@/lib/templates'
import type { SimulationResult } from '@/lib/types'
import { useSimulationRunner } from '@/lib/use-simulation-runner'
import { cn } from '@/lib/utils'

function verdict(r: SimulationResult) {
  const p = r.stats.probPositive
  if (p >= 80) return { label: 'Favorable', text: 'La décision améliore le profit dans la grande majorité des scénarios.', tone: 'positive' as const }
  if (p >= 55) return { label: 'Plutôt favorable', text: 'La décision est rentable plus souvent qu’elle ne l’est pas, mais le risque reste réel.', tone: 'positive' as const }
  if (p >= 45) return { label: 'Incertain', text: 'Les chances de gain et de perte sont proches. Affinez vos hypothèses ou testez une variante.', tone: 'default' as const }
  return { label: 'Défavorable', text: 'La décision réduit le profit dans la majorité des scénarios simulés.', tone: 'negative' as const }
}

function exportCsv(r: SimulationResult) {
  const lines = [
    ['indicateur', 'valeur'],
    ['decision', r.decision.title],
    ['iterations', r.params.iterations],
    ['horizon_mois', r.params.horizonMonths],
    ['impact_moyen', r.stats.mean.toFixed(2)],
    ['impact_median', r.stats.median.toFixed(2)],
    [`borne_basse_${r.confidence}`, r.stats.low.toFixed(2)],
    [`borne_haute_${r.confidence}`, r.stats.high.toFixed(2)],
    ['probabilite_gain_pct', r.stats.probPositive.toFixed(2)],
    [],
    ['mois', 'impact_cumule_moyen', 'borne_basse', 'borne_haute'],
    ...r.monthly.map((m) => [m.month, m.mean.toFixed(2), m.low.toFixed(2), m.high.toFixed(2)]),
  ]
  const csv = lines.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `simulation-${r.createdAt.slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function ResultsView() {
  const { hydrated, lastResult, history, saveToHistory, params } = useDecisionLab()
  const { run, running, progress } = useSimulationRunner()
  const id = useSearchParams().get('id')

  if (!hydrated) return <PageLoading />

  const result = id ? (history.find((h) => h.id === id) ?? null) : lastResult
  if (!result)
    return (
      <EmptyState
        icon={BarChart3}
        title={id ? 'Simulation introuvable' : 'Aucun résultat pour le moment'}
        description={id ? 'Cette simulation a peut-être été supprimée de l’historique.' : 'Décrivez une décision et lancez une simulation pour voir l’éventail des résultats possibles.'}
        href={id ? '/historique' : '/decision'}
        cta={id ? 'Voir l’historique' : 'Décrire une décision'}
      />
    )

  const c = result.currency
  const v = verdict(result)
  const saved = history.some((h) => h.id === result.id)
  const upliftPct = result.stats.baselineProfit !== 0 ? (result.stats.mean / Math.abs(result.stats.baselineProfit)) * 100 : 0

  return (
    <>
      <PageHeader
        eyebrow={`Étape 5 · Résultats · ${DECISION_TYPE_LABELS[result.decision.type]}`}
        title={result.decision.title}
        description={`${formatNumber(result.params.iterations)} scénarios sur ${result.params.horizonMonths} mois · calculé le ${formatDateTime(result.createdAt)} en ${formatNumber(result.durationMs)} ms`}
        actions={
          <>
            <Button variant="outline" size="lg" className="px-3" onClick={() => exportCsv(result)}>
              <Download aria-hidden />
              Exporter
            </Button>
            {!saved && (
              <Button
                variant="outline"
                size="lg"
                className="px-3"
                onClick={() => {
                  saveToHistory(result)
                  toast.success('Simulation enregistrée dans l’historique')
                }}
              >
                <Save aria-hidden />
                Enregistrer
              </Button>
            )}
            {!id && (
              <Button size="lg" className="px-3" onClick={() => run(params)} disabled={running}>
                <RefreshCw className={cn(running && 'animate-spin')} aria-hidden />
                {running ? `${Math.round((progress ?? 0) * 100)} %` : 'Relancer'}
              </Button>
            )}
          </>
        }
      />

      <Card className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:gap-8">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Probabilité que la décision augmente le profit</p>
          <p
            className={cn(
              'font-mono text-5xl font-semibold tracking-tight',
              v.tone === 'positive' && 'text-primary',
              v.tone === 'negative' && 'text-destructive',
            )}
          >
            {formatPct(result.stats.probPositive, 0)}
          </p>
        </div>
        <div className="flex flex-1 flex-col gap-1 border-t pt-4 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <p className="font-semibold">Verdict : {v.label}</p>
          <p className="text-pretty leading-relaxed text-muted-foreground">{v.text}</p>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Impact moyen sur le profit"
          value={formatSignedCurrency(result.stats.mean, c)}
          hint={`${formatPct(upliftPct, 1, true)} vs scénario de référence`}
          tone={result.stats.mean >= 0 ? 'positive' : 'negative'}
        />
        <Stat label="Impact médian" value={formatSignedCurrency(result.stats.median, c)} hint="La moitié des scénarios fait mieux" />
        <Stat
          label={`Intervalle à ${result.confidence} %`}
          value={`${formatCurrency(result.stats.low, c, true)} / ${formatCurrency(result.stats.high, c, true)}`}
          hint="Fourchette des scénarios plausibles"
        />
        <Stat label="Profit de référence" value={formatCurrency(result.stats.baselineProfit, c)} hint="Sans la décision, même horizon" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Distribution des résultats" description="Nombre de scénarios par niveau d’impact sur le profit" />
          <div className="flex flex-col gap-3 px-3 py-4 sm:px-5">
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-1" aria-hidden /> Gain</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-destructive" aria-hidden /> Perte</span>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-chart-2" aria-hidden /> Moyenne</span>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 border-t border-dashed border-muted-foreground" aria-hidden /> Intervalle {result.confidence} %</span>
            </div>
            <DistributionChart bins={result.histogram} currency={c} low={result.stats.low} high={result.stats.high} mean={result.stats.mean} />
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Ce qui pèse le plus" description="Impact si chaque hypothèse passe du pessimiste à l’optimiste" />
          <div className="p-5">
            <SensitivityChart items={result.sensitivity} currency={c} />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Impact cumulé dans le temps" description={`Moyenne et intervalle à ${result.confidence} %, mois par mois`} />
        <div className="px-3 py-4 sm:px-5">
          <CumulativeChart data={result.monthly} currency={c} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Hypothèses utilisées" />
        <dl className="grid gap-x-8 gap-y-3 p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Variation du prix', formatPct(result.decision.priceChangePct, 1, true)],
            ['Durée', `${result.decision.durationMonths} mois`],
            ['Coûts engagés', formatCurrency(result.decision.monthlyFixedCost * result.decision.durationMonths + result.decision.oneTimeCost, c)],
            ['Élasticité (pess. / prob. / opt.)', `${result.params.elasticity.min} / ${result.params.elasticity.mode} / ${result.params.elasticity.max}`],
            ['Hausse de demande', `${result.params.demandUpliftPct.min} / ${result.params.demandUpliftPct.mode} / ${result.params.demandUpliftPct.max} %`],
            ['Volatilité mensuelle', `${formatPct(result.calibration.monthlyVolatilityPct)} × ${result.params.volatilityMultiplier}`],
          ].map(([k, val]) => (
            <div key={k} className="flex justify-between gap-4 border-b pb-3">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right font-mono">{val}</dd>
            </div>
          ))}
        </dl>
        <div className="border-t px-5 py-4">
          <Link href="/parametres" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <SlidersHorizontal aria-hidden />
            Ajuster les hypothèses
          </Link>
        </div>
      </Card>

      <Disclaimer />
    </>
  )
}
