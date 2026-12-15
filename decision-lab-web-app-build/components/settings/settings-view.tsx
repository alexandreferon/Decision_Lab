'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { RotateCcw, Save } from 'lucide-react'
import { Card, CardHeader, Field, NumberInput, PageHeader, PageLoading, inputClass } from '@/components/shared/primitives'
import { Button } from '@/components/ui/button'
import { useDecisionLab } from '@/lib/store'
import type { Currency, Settings } from '@/lib/types'
import { cn } from '@/lib/utils'

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'USD', label: 'Dollar américain ($)' },
  { value: 'GBP', label: 'Livre sterling (£)' },
  { value: 'CHF', label: 'Franc suisse (CHF)' },
  { value: 'CAD', label: 'Dollar canadien ($ CA)' },
  { value: 'MAD', label: 'Dirham marocain (MAD)' },
]

export function SettingsView() {
  const { hydrated, settings, setSettings, params, setParams, resetAll } = useDecisionLab()
  const [draft, setDraft] = useState<Settings>(settings)

  useEffect(() => {
    if (hydrated) setDraft(settings)
  }, [hydrated, settings])

  if (!hydrated) return <PageLoading />

  const nameError = !draft.storeName.trim() ? 'Le nom est requis.' : draft.storeName.length > 60 ? '60 caractères maximum.' : undefined
  const iterError =
    !(Number.isInteger(draft.defaultIterations) && draft.defaultIterations >= 500 && draft.defaultIterations <= 100000)
      ? 'Entier entre 500 et 100 000.'
      : undefined

  function save(e: React.FormEvent) {
    e.preventDefault()
    if (nameError || iterError) return
    setSettings({ ...draft, storeName: draft.storeName.trim() })
    if (draft.defaultIterations !== settings.defaultIterations) setParams({ ...params, iterations: draft.defaultIterations })
    toast.success('Réglages enregistrés')
  }

  return (
    <>
      <PageHeader eyebrow="Réglages" title="Réglages de la boutique" description="Ces préférences s’appliquent à toutes vos prochaines simulations." />

      <form onSubmit={save} className="grid gap-6 lg:grid-cols-3" noValidate>
        <Card className="lg:col-span-2">
          <CardHeader title="Préférences" />
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <Field id="store" label="Nom de la boutique" error={nameError}>
              <input
                id="store"
                value={draft.storeName}
                maxLength={80}
                onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
                aria-invalid={!!nameError || undefined}
                className={inputClass}
              />
            </Field>
            <Field id="currency" label="Devise">
              <select
                id="currency"
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value as Currency })}
                className={inputClass}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </Field>
            <Field id="iters" label="Itérations par défaut" error={iterError}>
              <NumberInput id="iters" value={draft.defaultIterations} step={1000} onChange={(v) => setDraft({ ...draft, defaultIterations: v })} invalid={!!iterError} />
            </Field>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm font-medium">Niveau de confiance</legend>
              <div className="grid grid-cols-3 gap-2">
                {([80, 90, 95] as const).map((lvl) => (
                  <label
                    key={lvl}
                    className={cn(
                      'flex h-10 cursor-pointer items-center justify-center rounded-lg border font-mono text-sm transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30',
                      draft.confidence === lvl ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/50',
                    )}
                  >
                    <input type="radio" name="confidence" className="sr-only" checked={draft.confidence === lvl} onChange={() => setDraft({ ...draft, confidence: lvl })} />
                    {lvl} %
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex items-start gap-3 sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.autoSave}
                onChange={(e) => setDraft({ ...draft, autoSave: e.target.checked })}
                className="mt-1 size-4 accent-primary"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">Enregistrer automatiquement chaque simulation</span>
                <span className="text-xs text-muted-foreground">Sinon, utilisez le bouton « Enregistrer » sur la page Résultats.</span>
              </span>
            </label>
          </div>
          <div className="border-t px-5 py-4">
            <Button type="submit" size="lg" className="px-4" disabled={!!nameError || !!iterError}>
              <Save aria-hidden />
              Enregistrer les réglages
            </Button>
          </div>
        </Card>

        <Card className="h-fit">
          <CardHeader title="Données locales" description="Tout est stocké dans ce navigateur uniquement." />
          <div className="flex flex-col gap-4 p-5">
            <p className="text-sm leading-relaxed text-muted-foreground">
              La réinitialisation supprime vos données importées, la calibration, l’historique et les réglages, puis recharge les données d’exemple.
            </p>
            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={() => {
                if (window.confirm('Réinitialiser toutes les données de Decision Lab ? Cette action est irréversible.')) {
                  resetAll()
                  toast.success('Données réinitialisées')
                }
              }}
            >
              <RotateCcw aria-hidden />
              Tout réinitialiser
            </Button>
          </div>
        </Card>
      </form>
    </>
  )
}
