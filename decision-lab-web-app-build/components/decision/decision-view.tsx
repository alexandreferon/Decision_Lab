'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowRight, Megaphone, PencilRuler, Shirt, Tag, TicketPercent, type LucideIcon } from 'lucide-react'
import { Card, CardHeader, Field, NumberInput, PageHeader, PageLoading, inputClass } from '@/components/shared/primitives'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatPct } from '@/lib/format'
import { useDecisionLab } from '@/lib/store'
import { DECISION_TEMPLATES, getTemplate } from '@/lib/templates'
import type { Decision, DecisionType } from '@/lib/types'
import { cn } from '@/lib/utils'

const ICONS: Record<DecisionType, LucideIcon> = {
  prix: Tag,
  promotion: TicketPercent,
  marketing: Megaphone,
  collection: Shirt,
  personnalise: PencilRuler,
}

export function DecisionView() {
  const { hydrated, decision, setDecision, params, setParams, calibration, settings } = useDecisionLab()
  const [draft, setDraft] = useState<Decision>(decision)
  const router = useRouter()

  useEffect(() => {
    if (hydrated) setDraft(decision)
  }, [hydrated, decision])

  if (!hydrated) return <PageLoading />

  const set = <K extends keyof Decision>(key: K, v: Decision[K]) => setDraft((d) => ({ ...d, [key]: v }))

  function pickTemplate(type: DecisionType) {
    const t = getTemplate(type)
    setDraft({ type, ...t.decision })
  }

  const errors: Partial<Record<keyof Decision, string>> = {}
  if (!draft.title.trim()) errors.title = 'Donnez un nom à votre décision.'
  else if (draft.title.length > 120) errors.title = '120 caractères maximum.'
  if (draft.description.length > 1000) errors.description = '1000 caractères maximum.'
  if (!(draft.priceChangePct >= -90 && draft.priceChangePct <= 200)) errors.priceChangePct = 'Entre −90 % et +200 %.'
  if (!(Number.isInteger(draft.durationMonths) && draft.durationMonths >= 1 && draft.durationMonths <= 36))
    errors.durationMonths = 'Nombre entier entre 1 et 36.'
  if (!(draft.monthlyFixedCost >= 0)) errors.monthlyFixedCost = 'Ne peut pas être négatif.'
  if (!(draft.oneTimeCost >= 0)) errors.oneTimeCost = 'Ne peut pas être négatif.'
  const hasErrors = Object.keys(errors).length > 0

  const newPrice = calibration ? calibration.avgPrice * (1 + draft.priceChangePct / 100) : null
  const totalCost = draft.monthlyFixedCost * draft.durationMonths + draft.oneTimeCost

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (hasErrors) return
    const typeChanged = draft.type !== decision.type
    setDecision({ ...draft, title: draft.title.trim(), description: draft.description.trim() })
    if (typeChanged) {
      const t = getTemplate(draft.type)
      setParams({ ...params, ...structuredClone(t.params), horizonMonths: Math.max(params.horizonMonths, draft.durationMonths) })
      toast.success('Décision enregistrée', { description: 'Les hypothèses par défaut de ce type ont été appliquées.' })
    } else {
      toast.success('Décision enregistrée')
    }
    router.push('/parametres')
  }

  return (
    <>
      <PageHeader
        eyebrow="Étape 3 · Décision"
        title="Quelle décision voulez-vous tester ?"
        description="Choisissez un type de décision puis décrivez ce qui change concrètement : prix, durée et coûts engagés."
      />

      <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold">Type de décision</legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {DECISION_TEMPLATES.map((t) => {
              const Icon = ICONS[t.type]
              const active = draft.type === t.type
              return (
                <label
                  key={t.type}
                  className={cn(
                    'flex cursor-pointer flex-col gap-2 rounded-xl border bg-card p-4 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30',
                    active ? 'border-primary bg-primary/5' : 'hover:border-primary/50',
                  )}
                >
                  <input
                    type="radio"
                    name="type"
                    value={t.type}
                    checked={active}
                    onChange={() => pickTemplate(t.type)}
                    className="sr-only"
                  />
                  <Icon className={cn('size-5', active ? 'text-primary' : 'text-muted-foreground')} aria-hidden />
                  <span className="text-sm font-semibold">{t.label}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{t.summary}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title="Description" />
            <div className="grid gap-5 p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field id="title" label="Nom de la décision" error={errors.title}>
                  <input
                    id="title"
                    value={draft.title}
                    maxLength={140}
                    onChange={(e) => set('title', e.target.value)}
                    aria-invalid={!!errors.title || undefined}
                    className={inputClass}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field id="desc" label="Contexte (facultatif)" hint="Pourquoi envisagez-vous cette décision ?" error={errors.description}>
                  <textarea
                    id="desc"
                    rows={3}
                    value={draft.description}
                    onChange={(e) => set('description', e.target.value)}
                    className={cn(inputClass, 'h-auto py-2 leading-relaxed')}
                  />
                </Field>
              </div>
              <Field id="price" label="Variation du prix" hint="Négatif pour une remise" error={errors.priceChangePct}>
                <NumberInput id="price" value={draft.priceChangePct} onChange={(v) => set('priceChangePct', v)} suffix="%" invalid={!!errors.priceChangePct} />
              </Field>
              <Field id="duration" label="Durée d’application" error={errors.durationMonths}>
                <NumberInput id="duration" value={draft.durationMonths} min={1} max={36} onChange={(v) => set('durationMonths', v)} suffix="mois" invalid={!!errors.durationMonths} />
              </Field>
              <Field id="fixed" label="Coût mensuel supplémentaire" hint="Publicité, personnel, abonnements…" error={errors.monthlyFixedCost}>
                <NumberInput id="fixed" value={draft.monthlyFixedCost} step={50} min={0} onChange={(v) => set('monthlyFixedCost', v)} suffix={settings.currency} invalid={!!errors.monthlyFixedCost} />
              </Field>
              <Field id="once" label="Coût ponctuel" hint="Photos, prototypes, stock initial…" error={errors.oneTimeCost}>
                <NumberInput id="once" value={draft.oneTimeCost} step={100} min={0} onChange={(v) => set('oneTimeCost', v)} suffix={settings.currency} invalid={!!errors.oneTimeCost} />
              </Field>
            </div>
          </Card>

          <Card className="flex flex-col">
            <CardHeader title="En résumé" />
            <dl className="flex flex-1 flex-col gap-4 p-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Prix moyen actuel</dt>
                <dd className="font-mono">{calibration ? formatCurrency(calibration.avgPrice, settings.currency) : '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Nouveau prix moyen</dt>
                <dd className="font-mono font-semibold">
                  {newPrice !== null && Number.isFinite(newPrice) ? formatCurrency(newPrice, settings.currency) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Variation</dt>
                <dd className="font-mono">{Number.isFinite(draft.priceChangePct) ? formatPct(draft.priceChangePct, 1, true) : '—'}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t pt-4">
                <dt className="text-muted-foreground">Coût total engagé</dt>
                <dd className="font-mono font-semibold">{Number.isFinite(totalCost) ? formatCurrency(totalCost, settings.currency) : '—'}</dd>
              </div>
              <p className="mt-auto text-xs leading-relaxed text-muted-foreground">
                L’effet sur la demande (élasticité, hausse du trafic) se règle à l’étape suivante, sous forme de fourchettes.
              </p>
            </dl>
            <div className="border-t p-5">
              <Button type="submit" size="lg" className="w-full" disabled={hasErrors}>
                Continuer vers les paramètres
                <ArrowRight aria-hidden />
              </Button>
            </div>
          </Card>
        </div>
      </form>
    </>
  )
}
