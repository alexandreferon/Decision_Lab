'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { ArrowRight, CheckCircle2, Circle, History, Play } from 'lucide-react'
import { CategoryChart, MonthlySalesChart } from '@/components/charts/sales-charts'
import { Card, CardHeader, Disclaimer, PageHeader, PageLoading, Stat } from '@/components/shared/primitives'
import { buttonVariants } from '@/components/ui/button'
import { WORKFLOW } from '@/components/layout/nav-items'
import { aggregateByCategory, aggregateByMonth, summarize } from '@/lib/analytics'
import { formatCurrency, formatDateTime, formatNumber, formatPct, formatSignedCurrency } from '@/lib/format'
import { useDecisionLab } from '@/lib/store'
import { cn } from '@/lib/utils'

export function DashboardView() {
  const { hydrated, dataset, calibration, decision, lastResult, history, settings } = useDecisionLab()

  const data = useMemo(() => {
    if (!dataset) return null
    return {
      summary: summarize(dataset.rows),
      months: aggregateByMonth(dataset.rows),
      categories: aggregateByCategory(dataset.rows),
    }
  }, [dataset])

  if (!hydrated || !data || !dataset) return <PageLoading />

  const { summary, months, categories } = data
  const c = settings.currency
  const steps = [
    { done: true, detail: dataset.name },
    {
      done: !!calibration?.validatedAt,
      detail: calibration?.validatedAt ? 'Hypothèses de base validées' : 'À vérifier avant de simuler',
    },
    { done: decision.title.trim().length > 0, detail: decision.title || 'Aucune décision décrite' },
    { done: !!lastResult, detail: `${formatNumber(lastResult?.params.iterations ?? 0)} itérations` },
    {
      done: !!lastResult,
      detail: lastResult ? `Dernier résultat : ${formatSignedCurrency(lastResult.stats.mean, lastResult.currency)}` : 'Aucune simulation',
    },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Tableau de bord"
        title={`Bonjour, ${settings.storeName}`}
        description="Vue d’ensemble de vos ventes et de vos dernières simulations. Testez une décision avant de l’appliquer à votre boutique."
        actions={
          <Link href="/decision" className={cn(buttonVariants({ size: 'lg' }), 'px-4')}>
            <Play aria-hidden />
            Nouvelle simulation
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Chiffre d’affaires" value={formatCurrency(summary.revenue, c)} hint={`Sur ${months.length} mois observés`} />
        <Stat label="Marge brute" value={formatCurrency(summary.profit, c)} hint={`${formatPct(summary.marginPct)} du CA`} tone="positive" />
        <Stat label="Unités vendues" value={formatNumber(summary.units)} hint={`${summary.products} produits différents`} />
        <Stat label="Prix moyen" value={formatCurrency(summary.avgPrice, c)} hint="Par article vendu" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Ventes mensuelles" description="Chiffre d’affaires et marge brute par mois" />
          <div className="flex flex-col gap-3 px-3 py-4 sm:px-5">
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-chart-1" aria-hidden /> Chiffre d’affaires
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-chart-2" aria-hidden /> Marge brute
              </span>
            </div>
            <MonthlySalesChart data={months} currency={c} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Par catégorie" description="Chiffre d’affaires cumulé" />
          <div className="px-3 py-4 sm:px-5">
            <CategoryChart data={categories} currency={c} />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Parcours de simulation" description="Cinq étapes pour tester une décision" />
          <ol className="flex flex-col">
            {WORKFLOW.map((item, i) => (
              <li key={item.href} className="border-b last:border-b-0">
                <Link href={item.href} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/60">
                  {steps[i].done ? (
                    <CheckCircle2 className="size-5 shrink-0 text-primary" aria-label="Terminé" />
                  ) : (
                    <Circle className="size-5 shrink-0 text-muted-foreground" aria-label="À faire" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-medium">
                      {item.step}. {item.label}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{steps[i].detail}</span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader
            title="Simulations récentes"
            action={
              <Link href="/historique" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Tout voir
              </Link>
            }
          />
          {history.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
              <History className="size-6 text-muted-foreground" aria-hidden />
              <p className="text-sm text-muted-foreground">Vos simulations enregistrées apparaîtront ici.</p>
            </div>
          ) : (
            <ul className="flex flex-col">
              {history.slice(0, 4).map((h) => (
                <li key={h.id} className="border-b last:border-b-0">
                  <Link
                    href={`/resultats?id=${h.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/60"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">{h.decision.title}</span>
                      <span className="text-xs text-muted-foreground">{formatDateTime(h.createdAt)}</span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 font-mono text-sm font-semibold',
                        h.stats.mean >= 0 ? 'text-primary' : 'text-destructive',
                      )}
                    >
                      {formatSignedCurrency(h.stats.mean, h.currency)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Disclaimer compact />
    </>
  )
}
