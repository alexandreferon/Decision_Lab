'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowRight, Database, Download, FileSpreadsheet, Loader2, Upload } from 'lucide-react'
import { Card, CardHeader, Notice, PageHeader, PageLoading } from '@/components/shared/primitives'
import { Button } from '@/components/ui/button'
import { FIELD_LABELS, parseSalesCsv, type CsvParseResult } from '@/lib/csv'
import { formatCurrency, formatNumber } from '@/lib/format'
import { generateSampleRows, rowsToCsv } from '@/lib/sample-data'
import { useDecisionLab } from '@/lib/store'
import type { SaleRow } from '@/lib/types'
import { cn } from '@/lib/utils'

type Status =
  | { kind: 'idle' }
  | { kind: 'loading'; fileName: string }
  | { kind: 'error'; message: string }
  | { kind: 'parsed'; fileName: string; result: CsvParseResult }

const MAX_SIZE = 10 * 1024 * 1024

export function ImportView() {
  const { hydrated, dataset, setDataset, loadSample, settings } = useDecisionLab()
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  async function handleFile(file: File | undefined) {
    if (!file) return
    if (!/\.(csv|txt)$/i.test(file.name)) {
      setStatus({ kind: 'error', message: 'Format non pris en charge. Sélectionnez un fichier .csv.' })
      return
    }
    if (file.size > MAX_SIZE) {
      setStatus({ kind: 'error', message: 'Fichier trop volumineux (10 Mo maximum).' })
      return
    }
    setStatus({ kind: 'loading', fileName: file.name })
    try {
      const result = await parseSalesCsv(file)
      setStatus({ kind: 'parsed', fileName: file.name, result })
      toast.success('Fichier analysé', { description: `${formatNumber(result.rows.length)} lignes valides détectées.` })
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : 'Erreur inconnue lors de la lecture.' })
    }
  }

  function confirmImport() {
    if (status.kind !== 'parsed') return
    setDataset({
      name: status.fileName,
      source: 'import',
      rows: status.result.rows,
      importedAt: new Date().toISOString(),
    })
    toast.success('Données importées', { description: 'La calibration a été recalculée à partir de vos ventes.' })
    router.push('/calibration')
  }

  function downloadTemplate() {
    const csv = rowsToCsv(generateSampleRows().slice(0, 400))
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'decision-lab-exemple-ventes.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!hydrated) return <PageLoading />

  const previewRows: SaleRow[] =
    status.kind === 'parsed' ? status.result.rows.slice(0, 10) : (dataset?.rows.slice(0, 10) ?? [])

  return (
    <>
      <PageHeader
        eyebrow="Étape 1 · Données"
        title="Importer vos ventes"
        description="Chargez l’export CSV de votre boutique (Shopify, WooCommerce, tableur…). Le fichier est lu uniquement dans votre navigateur et n’est jamais envoyé sur un serveur."
        actions={
          <Button variant="outline" size="lg" className="px-3" onClick={downloadTemplate}>
            <Download aria-hidden />
            Modèle CSV
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Fichier CSV" description="Colonnes requises : date, quantite, prix_unitaire" />
          <div className="flex flex-col gap-4 p-5">
            <label
              htmlFor="csv-file"
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                handleFile(e.dataTransfer.files[0])
              }}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors',
                dragging ? 'border-primary bg-primary/5' : 'border-input hover:border-primary/60 hover:bg-muted/50',
              )}
            >
              {status.kind === 'loading' ? (
                <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
              ) : (
                <Upload className="size-8 text-primary" aria-hidden />
              )}
              <span className="font-semibold">
                {status.kind === 'loading' ? `Analyse de ${status.fileName}…` : 'Glissez votre fichier ici ou cliquez pour parcourir'}
              </span>
              <span className="text-sm text-muted-foreground">.csv · séparateur virgule ou point-virgule · 10 Mo max.</span>
              <input
                ref={inputRef}
                id="csv-file"
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(e) => {
                  handleFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>

            {status.kind === 'error' && (
              <Notice tone="error" title="Import impossible">
                {status.message}
              </Notice>
            )}

            {status.kind === 'parsed' && (
              <div className="flex flex-col gap-3">
                <Notice tone="success" title={`${status.fileName} est prêt à être importé`}>
                  {formatNumber(status.result.rows.length)} lignes valides sur {formatNumber(status.result.totalLines)}.
                  {status.result.warnings.length > 0 && (
                    <ul className="mt-1 list-disc pl-4">
                      {status.result.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  )}
                </Notice>
                <div className="flex flex-wrap gap-2 text-xs">
                  {Object.entries(status.result.mapping).map(([field, header]) => (
                    <span key={field} className="rounded-md bg-muted px-2 py-1">
                      <span className="text-muted-foreground">{header}</span> →{' '}
                      <span className="font-medium">{FIELD_LABELS[field as keyof typeof FIELD_LABELS]}</span>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="lg" className="px-4" onClick={confirmImport}>
                    Utiliser ces données
                    <ArrowRight aria-hidden />
                  </Button>
                  <Button variant="outline" size="lg" className="px-4" onClick={() => setStatus({ kind: 'idle' })}>
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Jeu de données actif" />
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                {dataset?.source === 'import' ? <FileSpreadsheet className="size-5" /> : <Database className="size-5" />}
              </span>
              <div className="flex min-w-0 flex-col">
                <p className="truncate font-medium">{dataset?.name ?? 'Aucun'}</p>
                <p className="text-sm text-muted-foreground">
                  {dataset ? `${formatNumber(dataset.rows.length)} lignes · ${dataset.source === 'import' ? 'importé' : 'données d’exemple'}` : '—'}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pas encore de fichier ? Explorez Decision Lab avec 12 mois de ventes réalistes d’une boutique de vêtements.
            </p>
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                loadSample()
                setStatus({ kind: 'idle' })
                toast.success('Données d’exemple chargées')
              }}
            >
              <Database aria-hidden />
              Charger les données d’exemple
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={status.kind === 'parsed' ? 'Aperçu du fichier' : 'Aperçu des données actives'}
          description="10 premières lignes"
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Produit</th>
                <th className="px-5 py-3 font-medium">Catégorie</th>
                <th className="px-5 py-3 text-right font-medium">Qté</th>
                <th className="px-5 py-3 text-right font-medium">Prix unit.</th>
                <th className="px-5 py-3 text-right font-medium">Coût unit.</th>
                <th className="px-5 py-3 font-medium">Canal</th>
              </tr>
            </thead>
            <tbody>
              {previewRows.map((r, i) => (
                <tr key={i} className="border-t">
                  <td className="px-5 py-2.5 font-mono text-xs">{r.date}</td>
                  <td className="px-5 py-2.5">{r.produit}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{r.categorie}</td>
                  <td className="px-5 py-2.5 text-right font-mono">{r.quantite}</td>
                  <td className="px-5 py-2.5 text-right font-mono">{formatCurrency(r.prixUnitaire, settings.currency)}</td>
                  <td className="px-5 py-2.5 text-right font-mono">{formatCurrency(r.coutUnitaire, settings.currency)}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">{r.canal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
