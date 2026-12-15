'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowRight, FileUp, RotateCcw } from 'lucide-react'
import { MonthlyUnitsChart } from '@/components/charts/sales-charts'
import { Card, CardHeader, EmptyState, Field, Notice, NumberInput, PageHeader, PageLoading } from '@/components/shared/primitives'
import { Button, buttonVariants } from '@/components/ui/button'
import { aggregateByMonth, computeCalibration } from '@/lib/analytics'
import { formatCurrency, formatDateTime, formatPct } from '@/lib/format'
import { useDecisionLab } from '@/lib/store'
import type { Calibration } from '@/lib/types'

export function CalibrationView() {
  const { hydrated, dataset, calibration, setCalibration, settings } = useDecisionLab()
  const [draft, setDraft] = useState<Calibration | null>(null)
  const router = useRouter()

  useEffect(() => {
    if (calibration) setDraft(calibration)
  }, [calibration])

  const months = useMemo(() => (dataset ? aggregateByMonth(dataset.rows) : []), [dataset])
  const computed = useMemo(() => (dataset ? computeCalibration(dataset.rows) : null), [dataset])

  if (!hydrated) return <PageLoading />
  if (!dataset || !draft || !computed)
    return (
      <EmptyState
        icon={FileUp}
        title="Aucune donnée à calibrer"
        description="Importez d’abord un fichier de ventes ou chargez les données d’exemple."
        href="/import"
        cta="Importer des données"
      />
    )

  const update = (key: keyof Calibration, v: number) => setDraft({ ...draft, [key]: v })
  const errors: Partial<Record<keyof Calibration, string>> = {}
  if (!(draft.avgMonthlyUnits > 0)) errors.avgMonthlyUnits = 'Doit être supérieur à 0.'
  if (!(draft.avgPrice > 0)) errors.avgPrice = 'Doit être supérieur à 0.'
  if (!(draft.avgUnitCost >= 0)) errors.avgUnitCost = 'Ne peut pas être négatif.'
  else if (draft.avgUnitCost >= draft.avgPrice) errors.avgUnitCost = 'Le coût doit rester inférieur au prix.'
  if (!(draft.monthlyVolatilityPct >= 0 && draft.monthlyVolatilityPct <= 100)) errors.monthlyVolatilityPct = 'Entre 0 et 100 %.'
  if (!(draft.monthlyGrowthPct >= -20 && draft.monthlyGrowthPct <= 20)) errors.monthlyGrowthPct = 'Entre −20 et 20 %.'
  const hasErrors = Object.keys(errors).length > 0
  const margin = draft.avgPrice > 0 ? ((draft.avgPrice - draft.avgUnitCost) / draft.avgPrice) * 100 : 0

  function save() {
    if (hasErrors || !draft) return
    setCalibration({ ...draft, validatedAt: new Date().toISOString() })
    toast.success('Calibration validée', { description: 'Ces valeurs servent de scénario de référence.' })
    router.push('/decision')
  }

  return (
    <>
      <PageHeader
        eyebrow="Étape 2 · Calibration"
        title="Calibrer le scénario de référence"
        description="Ces valeurs décrivent votre boutique « sans changement ». Elles sont calculées à partir de vos ventes ; ajustez-les si vous connaissez une saisonnalité ou un événement exceptionnel."
      />

      {months.length < 3 && (
        <Notice tone="info" title="Historique court">
          Seulement {months.length} mois de données : la volatilité et la croissance sont peu fiables. Vérifiez-les manuellement.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Hypothèses de base"
            description={draft.validatedAt ? `Validées le ${formatDateTime(draft.validatedAt)}` : 'Non validées'}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(computed)
                  toast('Valeurs recalculées depuis les données')
                }}
              >
                <RotateCcw aria-hidden />
                Recalculer
              </Button>
            }
          />
          <form
            className="grid gap-5 p-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <Field id="units" label="Unités vendues / mois" hint={`Calculé : ${computed.avgMonthlyUnits}`} error={errors.avgMonthlyUnits}>
              <NumberInput id="units" value={draft.avgMonthlyUnits} onChange={(v) => update('avgMonthlyUnits', v)} suffix="unités" invalid={!!errors.avgMonthlyUnits} />
            </Field>
            <Field id="price" label="Prix moyen de vente" hint={`Calculé : ${formatCurrency(computed.avgPrice, settings.currency)}`} error={errors.avgPrice}>
              <NumberInput id="price" value={draft.avgPrice} step={0.5} onChange={(v) => update('avgPrice', v)} suffix={settings.currency} invalid={!!errors.avgPrice} />
            </Field>
            <Field id="cost" label="Coût unitaire moyen" hint={`Marge unitaire : ${formatPct(margin)}`} error={errors.avgUnitCost}>
              <NumberInput id="cost" value={draft.avgUnitCost} step={0.5} onChange={(v) => update('avgUnitCost', v)} suffix={settings.currency} invalid={!!errors.avgUnitCost} />
            </Field>
            <Field id="vol" label="Volatilité mensuelle" hint="Écart type des ventes d’un mois à l’autre" error={errors.monthlyVolatilityPct}>
              <NumberInput id="vol" value={draft.monthlyVolatilityPct} step={0.5} onChange={(v) => update('monthlyVolatilityPct', v)} suffix="%" invalid={!!errors.monthlyVolatilityPct} />
            </Field>
            <Field id="growth" label="Croissance mensuelle tendancielle" hint={`Calculé : ${formatPct(computed.monthlyGrowthPct, 2, true)}`} error={errors.monthlyGrowthPct}>
              <NumberInput id="growth" value={draft.monthlyGrowthPct} step={0.1} onChange={(v) => update('monthlyGrowthPct', v)} suffix="%" invalid={!!errors.monthlyGrowthPct} />
            </Field>
            <div className="flex flex-col justify-end gap-2 rounded-lg bg-muted px-4 py-3">
              <p className="text-xs text-muted-foreground">Marge brute mensuelle de référence</p>
              <p className="font-mono text-lg font-semibold text-primary">
                {formatCurrency(draft.avgMonthlyUnits * (draft.avgPrice - draft.avgUnitCost), settings.currency)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="submit" size="lg" className="px-4" disabled={hasErrors}>
                Valider la calibration
                <ArrowRight aria-hidden />
              </Button>
              <Link href="/import" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                Changer de données
              </Link>
            </div>
          </form>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Unités vendues par mois" description={`${months.length} mois · ${dataset.name}`} />
          <div className="flex flex-col gap-4 px-3 py-4 sm:px-5">
            <MonthlyUnitsChart data={months} />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Plus les barres varient, plus la volatilité est forte et plus l’éventail des résultats simulés sera large.
            </p>
          </div>
        </Card>
      </div>
    </>
  )
}
