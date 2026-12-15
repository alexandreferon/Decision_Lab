'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, Play, Square, Target } from 'lucide-react'
import { Card, CardHeader, Disclaimer, EmptyState, Field, Notice, NumberInput, PageHeader, PageLoading } from '@/components/shared/primitives'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'
import { validateParams } from '@/lib/simulation'
import { useDecisionLab } from '@/lib/store'
import type { SimulationParams, Triangular } from '@/lib/types'
import { useSimulationRunner } from '@/lib/use-simulation-runner'

const ITERATION_PRESETS = [1000, 5000, 10000, 25000, 50000]

function TriangularInput({
  id,
  label,
  help,
  value,
  onChange,
  suffix,
  step,
}: {
  id: string
  label: string
  help: string
  value: Triangular
  onChange: (v: Triangular) => void
  suffix?: string
  step: number
}) {
  const invalid = !(value.min <= value.mode && value.mode <= value.max)
  return (
    <fieldset className="flex flex-col gap-3 border-b px-5 py-5 last:border-b-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{label}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{help}</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {(['min', 'mode', 'max'] as const).map((k) => (
          <Field key={k} id={`${id}-${k}`} label={k === 'min' ? 'Pessimiste' : k === 'mode' ? 'Probable' : 'Optimiste'}>
            <NumberInput
              id={`${id}-${k}`}
              value={value[k]}
              step={step}
              suffix={suffix}
              invalid={invalid}
              onChange={(v) => onChange({ ...value, [k]: v })}
            />
          </Field>
        ))}
      </div>
      {invalid && <p className="text-xs text-destructive">Il faut : pessimiste ≤ probable ≤ optimiste.</p>}
    </fieldset>
  )
}

export function ParametersView() {
  const { hydrated, params, setParams, decision, calibration } = useDecisionLab()
  const [draft, setDraft] = useState<SimulationParams>(params)
  const { run, cancel, progress, running } = useSimulationRunner()
  const router = useRouter()

  useEffect(() => {
    if (hydrated) setDraft(params)
  }, [hydrated, params])

  if (!hydrated) return <PageLoading />
  if (!calibration)
    return (
      <EmptyState
        icon={Target}
        title="Calibration requise"
        description="Importez vos ventes et validez la calibration avant de lancer une simulation."
        href="/import"
        cta="Commencer"
      />
    )

  const errors = validateParams(draft)
  const set = <K extends keyof SimulationParams>(k: K, v: SimulationParams[K]) => setDraft((d) => ({ ...d, [k]: v }))

  async function launch() {
    if (errors.length) return
    setParams(draft)
    const result = await run(draft)
    if (result) router.push('/resultats')
  }

  return (
    <>
      <PageHeader
        eyebrow="Étape 4 · Paramètres"
        title="Définir les incertitudes"
        description="Pour chaque hypothèse, indiquez une fourchette plutôt qu’une valeur unique. La simulation tire des milliers de combinaisons au hasard dans ces fourchettes."
      />

      {!calibration.validatedAt && (
        <Notice tone="info" title="Calibration non validée">
          Les valeurs de référence sont calculées automatiquement.{' '}
          <Link href="/calibration" className="font-medium text-primary underline underline-offset-4">
            Vérifiez-les
          </Link>{' '}
          pour des résultats plus fiables.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Hypothèses incertaines" description={`Décision : ${decision.title}`} />
          <TriangularInput
            id="elasticity"
            label="Élasticité-prix de la demande"
            help="De combien la demande varie quand le prix varie de 1 %. −1,2 signifie : +10 % de prix ⇒ −12 % de ventes."
            value={draft.elasticity}
            onChange={(v) => set('elasticity', v)}
            step={0.1}
          />
          <TriangularInput
            id="uplift"
            label="Hausse de la demande liée à la décision"
            help="Effet direct hors prix : visibilité, nouveauté, bouche-à-oreille."
            value={draft.demandUpliftPct}
            onChange={(v) => set('demandUpliftPct', v)}
            suffix="%"
            step={1}
          />
          <TriangularInput
            id="cost"
            label="Variation du coût unitaire"
            help="Changement du coût de production ou d’achat pendant la décision."
            value={draft.unitCostChangePct}
            onChange={(v) => set('unitCostChangePct', v)}
            suffix="%"
            step={0.5}
          />
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Simulation" />
            <div className="flex flex-col gap-5 p-5">
              <Field id="iterations" label="Nombre d’itérations" hint="Plus d’itérations = résultats plus stables, calcul plus long.">
                <NumberInput id="iterations" value={draft.iterations} step={1000} min={500} max={100000} onChange={(v) => set('iterations', Math.round(v))} />
              </Field>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Préréglages d’itérations">
                {ITERATION_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => set('iterations', n)}
                    aria-pressed={draft.iterations === n}
                    className="rounded-md border px-2.5 py-1 font-mono text-xs transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {formatNumber(n)}
                  </button>
                ))}
              </div>
              <Field id="horizon" label="Horizon d’analyse" hint={`La décision dure ${decision.durationMonths} mois.`}>
                <NumberInput id="horizon" value={draft.horizonMonths} min={1} max={36} onChange={(v) => set('horizonMonths', Math.round(v))} suffix="mois" />
              </Field>
              <Field id="vol" label="Multiplicateur de volatilité" hint="1 = volatilité observée. 1,5 = 50 % plus d’aléa.">
                <NumberInput id="vol" value={draft.volatilityMultiplier} step={0.1} min={0} max={5} onChange={(v) => set('volatilityMultiplier', v)} suffix="×" />
              </Field>
            </div>
          </Card>

          {errors.length > 0 && (
            <Notice tone="error" title="Paramètres à corriger">
              <ul className="list-disc pl-4">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </Notice>
          )}

          <Card className="flex flex-col gap-4 p-5">
            {running ? (
              <>
                <div className="flex flex-col gap-2" role="status" aria-live="polite">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
                      Simulation en cours…
                    </span>
                    <span className="font-mono">{Math.round((progress ?? 0) * 100)} %</span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round((progress ?? 0) * 100)}
                    aria-label="Progression de la simulation"
                  >
                    <div className="h-full bg-primary transition-[width]" style={{ width: `${(progress ?? 0) * 100}%` }} />
                  </div>
                </div>
                <Button variant="outline" size="lg" onClick={cancel}>
                  <Square aria-hidden />
                  Annuler
                </Button>
              </>
            ) : (
              <>
                <Button size="lg" className="h-11" onClick={launch} disabled={errors.length > 0}>
                  <Play aria-hidden />
                  Lancer {formatNumber(draft.iterations)} simulations
                </Button>
                <Link href="/decision" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                  Modifier la décision
                </Link>
              </>
            )}
          </Card>
        </div>
      </div>

      <Disclaimer compact />
    </>
  )
}
