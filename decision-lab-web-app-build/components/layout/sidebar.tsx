'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Check, FlaskConical } from 'lucide-react'
import { useDecisionLab } from '@/lib/store'
import { cn } from '@/lib/utils'
import { ARCHIVE, OVERVIEW, WORKFLOW, type NavItem } from './nav-items'

function useStepDone() {
  const { dataset, calibration, decision, lastResult } = useDecisionLab()
  return (step?: number) => {
    switch (step) {
      case 1:
        return !!dataset
      case 2:
        return !!calibration?.validatedAt
      case 3:
        return decision.title.trim().length > 0
      case 4:
      case 5:
        return !!lastResult
      default:
        return false
    }
  }
}

function NavLink({ item, onNavigate, done }: { item: NavItem; onNavigate?: () => void; done: boolean }) {
  const pathname = usePathname()
  const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
        active
          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
          : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
      )}
    >
      {item.step ? (
        <span
          className={cn(
            'flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs',
            done
              ? 'border-sidebar-primary bg-sidebar-primary text-sidebar-primary-foreground'
              : active
                ? 'border-sidebar-primary text-sidebar-primary'
                : 'border-sidebar-border text-sidebar-foreground/70',
          )}
        >
          {done ? <Check className="size-3.5" aria-hidden /> : item.step}
          <span className="sr-only">{done ? ' (terminé)' : ''}</span>
        </span>
      ) : (
        <Icon className="size-5 shrink-0" aria-hidden />
      )}
      <span className="truncate">{item.label}</span>
    </Link>
  )
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { settings, dataset } = useDecisionLab()
  const isDone = useStepDone()
  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-3 px-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
          <FlaskConical className="size-5" aria-hidden />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-base font-bold tracking-tight text-sidebar-accent-foreground">Decision Lab</span>
          <span className="text-xs text-sidebar-foreground/60">Simulateur pour boutiques</span>
        </span>
      </Link>

      <nav aria-label="Navigation principale" className="flex flex-1 flex-col gap-6 overflow-y-auto">
        <div className="flex flex-col gap-1">
          {OVERVIEW.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onNavigate} done={false} />
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">
            Parcours de simulation
          </p>
          {WORKFLOW.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onNavigate} done={isDone(item.step)} />
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50">Espace</p>
          {ARCHIVE.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onNavigate} done={false} />
          ))}
        </div>
      </nav>

      <div className="rounded-lg border border-sidebar-border px-3 py-3">
        <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">{settings.storeName}</p>
        <p className="truncate text-xs text-sidebar-foreground/60">
          {dataset ? `${dataset.rows.length.toLocaleString('fr-FR')} lignes de ventes` : 'Aucune donnée'}
        </p>
      </div>
    </div>
  )
}
