import Link from 'next/link'
import { AlertTriangle, Info, Loader2, type LucideIcon } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-2xl flex-col gap-2">
        {eyebrow && (
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-primary">{eyebrow}</p>
        )}
        <h1 className="text-balance text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        {description && <p className="text-pretty leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn('rounded-xl border bg-card text-card-foreground', className)} {...props}>
      {children}
    </section>
  )
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function Stat({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string
  value: string
  hint?: string
  tone?: 'default' | 'positive' | 'negative' | 'accent'
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border bg-card px-5 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn(
          'font-mono text-2xl font-semibold tracking-tight',
          tone === 'positive' && 'text-primary',
          tone === 'negative' && 'text-destructive',
        )}
      >
        {value}
      </p>
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function Disclaimer({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div
      role="note"
      className={cn(
        'flex gap-3 rounded-xl border border-accent/50 bg-accent/10 px-4 py-3 text-sm leading-relaxed',
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-accent-foreground" aria-hidden />
      <p>
        <strong className="font-semibold">Simulation, pas prédiction.</strong>{' '}
        {compact
          ? 'Les résultats découlent de vos hypothèses et de vos ventes passées ; ils ne garantissent aucun résultat futur.'
          : 'Ces résultats sont calculés à partir de vos ventes passées et des hypothèses que vous avez saisies. Ils décrivent un éventail de scénarios plausibles, pas un résultat garanti. Changez les hypothèses pour voir à quel point la conclusion est robuste.'}
      </p>
    </div>
  )
}

export function Notice({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'error' | 'success'
  title: string
  children?: React.ReactNode
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed',
        tone === 'error' && 'border-destructive/40 bg-destructive/5 text-destructive',
        tone === 'success' && 'border-primary/30 bg-primary/5',
        tone === 'info' && 'bg-muted',
      )}
    >
      {tone === 'error' ? (
        <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
      ) : (
        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      )}
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{title}</p>
        {children && <div className={cn(tone !== 'error' && 'text-muted-foreground')}>{children}</div>}
      </div>
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  href,
  cta,
}: {
  icon: LucideIcon
  title: string
  description: string
  href?: string
  cta?: string
}) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-primary">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">{description}</p>
      {href && cta && (
        <Link href={href} className={cn(buttonVariants({ size: 'lg' }), 'mt-2 px-4')}>
          {cta}
        </Link>
      )}
    </Card>
  )
}

export function PageLoading({ label = 'Chargement de vos données…' }: { label?: string }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {label}
      </div>
      <div className="h-9 w-2/3 max-w-md animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl bg-muted" />
    </div>
  )
}

export const inputClass =
  'h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 aria-invalid:border-destructive disabled:opacity-60'

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

export function NumberInput({
  id,
  value,
  onChange,
  suffix,
  step = 1,
  min,
  max,
  invalid,
}: {
  id: string
  value: number
  onChange: (v: number) => void
  suffix?: string
  step?: number
  min?: number
  max?: number
  invalid?: boolean
}) {
  return (
    <div className="relative">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
        aria-invalid={invalid || undefined}
        className={cn(inputClass, 'font-mono', suffix && 'pr-12')}
      />
      {suffix && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
          {suffix}
        </span>
      )}
    </div>
  )
}
