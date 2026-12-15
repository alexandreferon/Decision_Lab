'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { History, Search, Trash2 } from 'lucide-react'
import { Card, EmptyState, PageHeader, PageLoading, inputClass } from '@/components/shared/primitives'
import { Button } from '@/components/ui/button'
import { formatDateTime, formatNumber, formatPct, formatSignedCurrency } from '@/lib/format'
import { useDecisionLab } from '@/lib/store'
import { DECISION_TEMPLATES, DECISION_TYPE_LABELS } from '@/lib/templates'
import type { DecisionType } from '@/lib/types'
import { cn } from '@/lib/utils'

export function HistoryView() {
  const { hydrated, history, removeFromHistory, clearHistory } = useDecisionLab()
  const [query, setQuery] = useState('')
  const [type, setType] = useState<DecisionType | 'all'>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return history.filter((h) => (type === 'all' || h.decision.type === type) && (!q || h.decision.title.toLowerCase().includes(q)))
  }, [history, query, type])

  if (!hydrated) return <PageLoading />
  if (history.length === 0)
    return (
      <>
        <PageHeader eyebrow="Historique" title="Simulations enregistrées" />
        <EmptyState
          icon={History}
          title="Aucune simulation enregistrée"
          description="Chaque simulation lancée est enregistrée ici (modifiable dans les réglages) pour comparer vos décisions."
          href="/decision"
          cta="Tester une décision"
        />
      </>
    )

  return (
    <>
      <PageHeader
        eyebrow="Historique"
        title="Simulations enregistrées"
        description={`${history.length} simulation${history.length > 1 ? 's' : ''} conservée${history.length > 1 ? 's' : ''} dans ce navigateur (50 maximum).`}
        actions={
          <Button
            variant="outline"
            size="lg"
            className="px-3"
            onClick={() => {
              if (window.confirm('Supprimer toutes les simulations de l’historique ?')) {
                clearHistory()
                toast.success('Historique vidé')
              }
            }}
          >
            <Trash2 aria-hidden />
            Tout supprimer
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="search" className="sr-only">Rechercher une simulation</label>
          <input
            id="search"
            type="search"
            placeholder="Rechercher par nom de décision…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={cn(inputClass, 'pl-9')}
          />
        </div>
        <label htmlFor="type-filter" className="sr-only">Filtrer par type</label>
        <select
          id="type-filter"
          value={type}
          onChange={(e) => setType(e.target.value as DecisionType | 'all')}
          className={cn(inputClass, 'sm:w-56')}
        >
          <option value="all">Tous les types</option>
          {DECISION_TEMPLATES.map((t) => (
            <option key={t.type} value={t.type}>{t.label}</option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted-foreground">Aucune simulation ne correspond à votre recherche.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Décision</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 text-right font-medium">Itérations</th>
                  <th className="px-5 py-3 text-right font-medium">Impact moyen</th>
                  <th className="px-5 py-3 text-right font-medium">Proba. gain</th>
                  <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((h) => (
                  <tr key={h.id} className="border-t transition-colors hover:bg-muted/40">
                    <td className="px-5 py-3">
                      <Link href={`/resultats?id=${h.id}`} className="flex flex-col font-medium hover:text-primary">
                        {h.decision.title}
                        <span className="text-xs font-normal text-muted-foreground">{DECISION_TYPE_LABELS[h.decision.type]}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{formatDateTime(h.createdAt)}</td>
                    <td className="px-5 py-3 text-right font-mono">{formatNumber(h.params.iterations)}</td>
                    <td className={cn('px-5 py-3 text-right font-mono font-semibold', h.stats.mean >= 0 ? 'text-primary' : 'text-destructive')}>
                      {formatSignedCurrency(h.stats.mean, h.currency)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono">{formatPct(h.stats.probPositive, 0)}</td>
                    <td className="px-5 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Supprimer « ${h.decision.title} »`}
                        onClick={() => {
                          removeFromHistory(h.id)
                          toast.success('Simulation supprimée')
                        }}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
