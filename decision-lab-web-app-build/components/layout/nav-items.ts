import {
  BarChart3,
  FileUp,
  History,
  LayoutDashboard,
  Lightbulb,
  Settings,
  SlidersHorizontal,
  Target,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = { href: string; label: string; icon: LucideIcon; step?: number }

export const OVERVIEW: NavItem[] = [{ href: '/', label: 'Tableau de bord', icon: LayoutDashboard }]

export const WORKFLOW: NavItem[] = [
  { href: '/import', label: 'Importer les données', icon: FileUp, step: 1 },
  { href: '/calibration', label: 'Calibration', icon: Target, step: 2 },
  { href: '/decision', label: 'Décrire la décision', icon: Lightbulb, step: 3 },
  { href: '/parametres', label: 'Paramètres', icon: SlidersHorizontal, step: 4 },
  { href: '/resultats', label: 'Résultats', icon: BarChart3, step: 5 },
]

export const ARCHIVE: NavItem[] = [
  { href: '/historique', label: 'Historique', icon: History },
  { href: '/reglages', label: 'Réglages', icon: Settings },
]
