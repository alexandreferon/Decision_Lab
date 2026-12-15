import type { Dataset, SaleRow } from './types'

const PRODUCTS = [
  { produit: 'T-shirt coton bio', categorie: 'T-shirts', prix: 29, cout: 9.5, poids: 1.6, saison: 'ete' },
  { produit: 'T-shirt rayé marinière', categorie: 'T-shirts', prix: 35, cout: 11, poids: 1.1, saison: 'ete' },
  { produit: 'Robe lin midi', categorie: 'Robes', prix: 79, cout: 27, poids: 0.8, saison: 'ete' },
  { produit: 'Robe portefeuille', categorie: 'Robes', prix: 69, cout: 23, poids: 0.7, saison: 'neutre' },
  { produit: 'Jean droit brut', categorie: 'Jeans', prix: 89, cout: 31, poids: 0.9, saison: 'neutre' },
  { produit: 'Jean mom délavé', categorie: 'Jeans', prix: 79, cout: 27, poids: 0.8, saison: 'neutre' },
  { produit: 'Pull laine mérinos', categorie: 'Pulls', prix: 95, cout: 34, poids: 0.7, saison: 'hiver' },
  { produit: 'Sweat à capuche', categorie: 'Pulls', prix: 59, cout: 19, poids: 1.0, saison: 'hiver' },
  { produit: 'Veste en jean', categorie: 'Vestes', prix: 109, cout: 39, poids: 0.4, saison: 'neutre' },
  { produit: 'Trench court', categorie: 'Vestes', prix: 149, cout: 55, poids: 0.3, saison: 'hiver' },
  { produit: 'Tote bag toile', categorie: 'Accessoires', prix: 19, cout: 5, poids: 1.2, saison: 'neutre' },
  { produit: 'Bonnet côtelé', categorie: 'Accessoires', prix: 25, cout: 7, poids: 0.8, saison: 'hiver' },
] as const

const CHANNELS = [
  { canal: 'Site web', poids: 0.55 },
  { canal: 'Instagram', poids: 0.3 },
  { canal: 'Marketplace', poids: 0.15 },
]

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seasonFactor(month: number, saison: string) {
  if (saison === 'ete') return [0.6, 0.6, 0.8, 1.0, 1.3, 1.5, 1.6, 1.4, 1.0, 0.7, 0.6, 0.7][month]
  if (saison === 'hiver') return [1.4, 1.2, 0.9, 0.7, 0.5, 0.4, 0.4, 0.5, 0.9, 1.2, 1.5, 1.7][month]
  return 1
}

const GLOBAL_SEASON = [0.85, 0.75, 0.9, 0.95, 1.0, 1.05, 1.1, 0.9, 1.0, 1.05, 1.35, 1.45]

export function generateSampleRows(): SaleRow[] {
  const rand = mulberry32(42)
  const rows: SaleRow[] = []
  const start = new Date(Date.UTC(2025, 11, 1))
  const end = new Date(Date.UTC(2026, 10, 30))
  let dayIndex = 0

  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const month = d.getUTCMonth()
    const weekday = d.getUTCDay()
    const weekendBoost = weekday === 0 || weekday === 6 ? 1.2 : 1
    const trend = 1 + dayIndex * 0.0006
    const date = d.toISOString().slice(0, 10)

    for (const p of PRODUCTS) {
      const lambda = 1.9 * p.poids * seasonFactor(month, p.saison) * GLOBAL_SEASON[month] * weekendBoost * trend
      const qty = Math.round(lambda * (0.5 + rand()))
      if (qty <= 0) continue
      const r = rand()
      const canal = r < CHANNELS[0].poids ? CHANNELS[0].canal : r < CHANNELS[0].poids + CHANNELS[1].poids ? CHANNELS[1].canal : CHANNELS[2].canal
      const discount = month === 0 || month === 6 ? 0.8 : 1
      rows.push({
        date,
        produit: p.produit,
        categorie: p.categorie,
        quantite: qty,
        prixUnitaire: Math.round(p.prix * discount * 100) / 100,
        coutUnitaire: p.cout,
        canal,
      })
    }
    dayIndex++
  }
  return rows
}

export function createSampleDataset(): Dataset {
  return {
    name: 'Exemple — Atelier Lin & Coton (12 mois)',
    source: 'exemple',
    rows: generateSampleRows(),
    importedAt: new Date().toISOString(),
  }
}

export function rowsToCsv(rows: SaleRow[]) {
  const header = 'date,produit,categorie,quantite,prix_unitaire,cout_unitaire,canal'
  const lines = rows.map((r) =>
    [r.date, `"${r.produit}"`, r.categorie, r.quantite, r.prixUnitaire, r.coutUnitaire, r.canal].join(','),
  )
  return [header, ...lines].join('\n')
}
