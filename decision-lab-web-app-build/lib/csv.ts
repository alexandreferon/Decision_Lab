import Papa from 'papaparse'
import type { SaleRow } from './types'

type Field = keyof SaleRow

const ALIASES: Record<Field, string[]> = {
  date: ['date', 'jour', 'date_commande', 'order_date'],
  produit: ['produit', 'product', 'article', 'nom_produit', 'product_name'],
  categorie: ['categorie', 'category', 'famille', 'type'],
  quantite: ['quantite', 'quantity', 'qty', 'qte', 'unites', 'units'],
  prixUnitaire: ['prix_unitaire', 'prix', 'price', 'unit_price', 'prix_vente'],
  coutUnitaire: ['cout_unitaire', 'cout', 'cost', 'unit_cost', 'prix_achat'],
  canal: ['canal', 'channel', 'source', 'canal_vente'],
}

const REQUIRED: Field[] = ['date', 'quantite', 'prixUnitaire']

export const FIELD_LABELS: Record<Field, string> = {
  date: 'Date',
  produit: 'Produit',
  categorie: 'Catégorie',
  quantite: 'Quantité',
  prixUnitaire: 'Prix unitaire',
  coutUnitaire: 'Coût unitaire',
  canal: 'Canal',
}

function normalize(header: string) {
  return header
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_')
}

function parseNumber(value: unknown) {
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return Number.NaN
  const cleaned = value.replace(/[€$£\s\u00a0]/g, '').replace(',', '.')
  return cleaned === '' ? Number.NaN : Number(cleaned)
}

function parseDate(value: string) {
  const v = value.trim()
  const fr = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
  if (fr) return `${fr[3]}-${fr[2].padStart(2, '0')}-${fr[1].padStart(2, '0')}`
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  return null
}

export type CsvParseResult = {
  rows: SaleRow[]
  headers: string[]
  mapping: Partial<Record<Field, string>>
  totalLines: number
  invalidLines: number
  warnings: string[]
}

export function parseSalesCsv(file: File): Promise<CsvParseResult> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? []
        if (headers.length === 0) {
          reject(new Error('Le fichier ne contient aucune ligne d’en-tête.'))
          return
        }

        const mapping: Partial<Record<Field, string>> = {}
        for (const field of Object.keys(ALIASES) as Field[]) {
          const found = headers.find((h) => ALIASES[field].includes(normalize(h)))
          if (found) mapping[field] = found
        }

        const missing = REQUIRED.filter((f) => !mapping[f])
        if (missing.length > 0) {
          reject(
            new Error(
              `Colonnes obligatoires introuvables : ${missing.map((f) => FIELD_LABELS[f]).join(', ')}. Colonnes détectées : ${headers.join(', ')}.`,
            ),
          )
          return
        }

        const warnings: string[] = []
        if (!mapping.coutUnitaire) warnings.push('Aucune colonne de coût : un coût de 35 % du prix sera utilisé.')
        if (!mapping.categorie) warnings.push('Aucune colonne de catégorie : « Non classé » sera utilisé.')

        let invalid = 0
        const rows: SaleRow[] = []
        for (const raw of results.data) {
          const date = parseDate(String(raw[mapping.date!] ?? ''))
          const quantite = parseNumber(raw[mapping.quantite!])
          const prix = parseNumber(raw[mapping.prixUnitaire!])
          const cout = mapping.coutUnitaire ? parseNumber(raw[mapping.coutUnitaire]) : prix * 0.35
          if (!date || !Number.isFinite(quantite) || !Number.isFinite(prix) || !Number.isFinite(cout) || quantite < 0 || prix < 0) {
            invalid++
            continue
          }
          rows.push({
            date,
            produit: mapping.produit ? String(raw[mapping.produit] ?? '').trim() || 'Sans nom' : 'Sans nom',
            categorie: mapping.categorie ? String(raw[mapping.categorie] ?? '').trim() || 'Non classé' : 'Non classé',
            quantite,
            prixUnitaire: prix,
            coutUnitaire: cout,
            canal: mapping.canal ? String(raw[mapping.canal] ?? '').trim() || 'Inconnu' : 'Inconnu',
          })
        }

        if (rows.length === 0) {
          reject(new Error('Aucune ligne valide trouvée. Vérifiez le format des dates (AAAA-MM-JJ ou JJ/MM/AAAA) et des nombres.'))
          return
        }
        if (invalid > 0) warnings.push(`${invalid} ligne(s) ignorée(s) car incomplètes ou mal formatées.`)

        resolve({ rows, headers, mapping, totalLines: results.data.length, invalidLines: invalid, warnings })
      },
      error: (err) => reject(new Error(`Lecture impossible : ${err.message}`)),
    })
  })
}
